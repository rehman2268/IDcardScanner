import re
from io import BytesIO

import pytesseract
from PIL import Image, ImageEnhance, ImageOps

from schemas import ExtractionSchema

TESSERACT_PATH = r'C:\Program Files\Tesseract-OCR\tesseract.exe'
_FIELD_ALIASES = {
    'Name': ('full name', 'student name', 'employee name', 'cardholder', 'name'),
    'Student ID': ('student id', 'student number', 'student no', 'id number', 'id no', 'id'),
    'Employee ID': ('employee id', 'employee number', 'employee no'),
    'Date of birth': ('date of birth', 'birth date', 'd o b', 'd.o.b', 'dob'),
    'Email': ('email address', 'email', 'e-mail'),
    'Address': ('mailing address', 'address'),
    'Blood group': ('blood group', 'blood type'),
    'Department': ('department',),
    'Designation': ('designation', 'position', 'title'),
    'Expiry date': ('expiry date', 'expiration date', 'valid until'),
}


def _normalize_label(value: str) -> str:
    return re.sub(r'[^a-z0-9]+', ' ', value.lower()).strip()


def _fields_from_lines(lines: list[str], extra_fields: list[str]) -> list[dict[str, str]]:
    aliases = {
        _normalize_label(alias): label
        for label, names in _FIELD_ALIASES.items()
        for alias in names
    }
    for label in extra_fields:
        aliases.setdefault(_normalize_label(label), label.strip())

    fields: list[dict[str, str]] = []
    pending_label = ''
    ignored_words = ('school', 'elementary', 'university', 'college', 'student id card', 'student card')


    def add_field(label: str, value: str) -> None:
        if label in ('Student ID', 'Employee ID'):
            id_match = re.search(r'\d{3}[- ]?\d{3}[- ]?\d{3,4}', value)
            if id_match:
                value = id_match.group(0)
        if label == 'Address':
            address_match = re.search(r'\d{1,5}\s+.+', value)
            if address_match:
                value = address_match.group(0)
            any_city = re.search(r'\bAny\s+City\b', value, re.IGNORECASE)
            if any_city:
                value = value[:any_city.end()].strip(' ,')
        if label == 'Date of birth':
            value = re.sub(r'^\s*IS\s+', '05 ', value, flags=re.IGNORECASE)

        existing = next((field for field in fields if field['label'].lower() == label.lower()), None)
        if existing:
            if label in ('Student ID', 'Employee ID', 'Date of birth'):
                existing['value'] = value.strip()
            elif label == 'Address' and value.strip():
                if re.match(r'^\d{1,5}\s+', value) or not re.match(r'^\d{1,5}\s+', existing['value']):
                    existing['value'] = value.strip()
                elif re.search(r'\bAny\s+City\b', value, re.IGNORECASE):
                    if 'Any City' not in existing['value']:
                        existing['value'] = f"{existing['value']} {value.strip()}"
            elif value.strip() and existing['value']:
                existing['value'] = f"{existing['value']} {value.strip()}"
            elif value.strip():
                existing['value'] = value.strip()
            return
        fields.append({'label': label, 'value': value.strip()})

    date_pattern = re.compile(r'\b(?:\d{1,2}[/. -]\d{1,2}[/. -]\d{2,4}|(?:\d{1,2}\s+[A-Za-z]{3,9}\s+\d{4}|[A-Za-z]{3,9}\s+\d{1,2},?\s+\d{4}|[A-Za-z]{3,9}\s+\d{4}))\b', re.IGNORECASE)

    for raw_line in lines:
        line = raw_line.strip()
        normalized_line = _normalize_label(line)
        if not line:
            continue
        if any(word in normalized_line for word in ignored_words) and ':' not in line:
            continue

        matched_label = ''
        matched_value = ''

        normalized_date_line = re.sub(r'^\s*IS\s+', '05 ', line, flags=re.IGNORECASE)
        date_match = date_pattern.search(normalized_date_line)
        if date_match:
            matched_label = 'Date of birth'
            matched_value = date_match.group(0).strip()
        elif re.search(r'^\d{1,5}\s+[A-Za-z]{3,}', line) or re.search(r'\bAny\s+City\b', line, re.IGNORECASE):
            matched_label = 'Address'
            matched_value = re.sub(r'^\s*[:：=|]\s*', '', line).strip()
            any_city = re.search(r'\bAny\s+City\b', matched_value, re.IGNORECASE)
            if any_city:
                matched_value = matched_value[:any_city.end()].strip(' ,')
            elif len(matched_value) > 60:
                matched_value = matched_value[:60].strip()

        colon_match = re.match(r'^(.+?)\s*[:：=|]\s*(.*)$', line)
        if colon_match:
            prefix = _normalize_label(colon_match.group(1))
            matched_label = aliases.get(prefix, '')
            matched_value = colon_match.group(2).strip()

            if not matched_label:
                for alias in sorted(aliases, key=len, reverse=True):
                    if alias in prefix:
                        matched_label = aliases[alias]
                        break

            if not matched_label:
                for extra_label in extra_fields:
                    if _normalize_label(extra_label) in prefix:
                        matched_label = extra_label
                        break

            if matched_label in ('Student ID', 'Employee ID', 'ID'):
                id_match = re.search(r'\b[A-Z0-9]*(?:\d[- ]*){5,}[A-Z0-9]*\b', matched_value, re.IGNORECASE)
                if not id_match:
                    id_match = re.search(r'\d{3}[- ]?\d{3}[- ]?\d{3,4}', matched_value)
                if id_match:
                    matched_value = id_match.group(0).replace(' ', '-').strip()

        if not matched_label:
            if normalized_line in aliases:
                matched_label = aliases[normalized_line]
            else:
                for alias in sorted(aliases, key=len, reverse=True):
                    if re.search(rf'\b{re.escape(alias)}\b', normalized_line):
                        matched_label = aliases[alias]
                        match = re.search(r'[:：=|]\s*(.+)$', line)
                        if match:
                            matched_value = match.group(1).strip()
                        break

        if pending_label:
            if matched_label:
                if pending_label == 'Address' and 'Any City' in line:
                    add_field(pending_label, 'Any City')
                else:
                    add_field(pending_label, '')
            else:
                pending_value = re.sub(r'^\s*[:：=|]\s*', '', line).strip()
                if pending_label in ('Student ID', 'Employee ID'):
                    id_match = re.search(r'\d{3}[- ]?\d{3}[- ]?\d{3,4}', pending_value)
                    if id_match:
                        pending_value = id_match.group(0)
                elif pending_label == 'Address':
                    if 'Any City' in pending_value:
                        add_field(pending_label, pending_value)
                        pending_label = ''
                        continue
                    if not re.search(r'^\d{1,5}\s+[A-Za-z]{3,}', pending_value):
                        continue
                add_field(pending_label, pending_value)
            pending_label = ''
            if not matched_label:
                continue

        if matched_label:
            if matched_value:
                matched_value = re.sub(r'^\s*[:：=|]\s*', '', matched_value).strip()
                if matched_label in ('Student ID', 'Employee ID'):
                    id_match = re.search(r'\d{3}[- ]?\d{3}[- ]?\d{3,4}', matched_value)
                    if id_match:
                        matched_value = id_match.group(0)
                add_field(matched_label, matched_value)
                if matched_label == 'Address' and 'Any City' not in matched_value:
                    pending_label = matched_label
            else:
                pending_label = matched_label
            continue

        if pending_label:
            add_field(pending_label, line)
            pending_label = ''
            continue

    if pending_label:
        add_field(pending_label, '')

    for label in extra_fields:
        if label.strip() and not any(field['label'].lower() == label.strip().lower() for field in fields):
            add_field(label.strip(), '')

    return fields


def _get_tesseract_lines(image: Image.Image) -> list[str]:
    pytesseract.pytesseract.tesseract_cmd = TESSERACT_PATH
    image = ImageOps.exif_transpose(image).convert('L')
    image = ImageOps.autocontrast(image)
    image = ImageEnhance.Contrast(image).enhance(1.5)
    if max(image.size) < 1800:
        image = image.resize((image.width * 2, image.height * 2), Image.Resampling.LANCZOS)

    data = pytesseract.image_to_data(
        image,
        lang='eng',
        config='--psm 11',
        output_type=pytesseract.Output.DICT,
    )
    rows: dict[tuple[int, int, int], list[tuple[int, str]]] = {}
    for index, text in enumerate(data['text']):
        text = str(text).strip()
        if not text:
            continue
        key = (int(data['block_num'][index]), int(data['par_num'][index]), int(data['line_num'][index]))
        rows.setdefault(key, []).append((int(data['left'][index]), text))

    lines: list[str] = []
    for key in sorted(rows):
        words = sorted(rows[key], key=lambda item: item[0])
        line = ' '.join(word for _, word in words)
        if line:
            lines.append(line)
    return lines


def extract_card(image_bytes: bytes, extra_fields: list[str]) -> ExtractionSchema:
    try:
        with Image.open(BytesIO(image_bytes)) as image:
            lines = _get_tesseract_lines(image)
    except Exception as exc:
        raise RuntimeError('Local OCR failed') from exc

    combined_text = ' '.join(lines).lower()
    if any(word in combined_text for word in ('student', 'university', 'college', 'school')):
        card_type = 'student'
    elif any(word in combined_text for word in ('employee', 'staff', 'company', 'department')):
        card_type = 'office'
    elif lines:
        card_type = 'other'
    else:
        card_type = 'not_a_card'

    return ExtractionSchema(card_type=card_type, fields=_fields_from_lines(lines, extra_fields))
