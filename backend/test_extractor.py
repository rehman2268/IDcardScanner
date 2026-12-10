from extractor import _fields_from_lines


def test_extracts_labeled_name_and_preserves_unlabeled_text():
    fields = _fields_from_lines(['STUDENT CARD', 'Name: Arif Javaid'], ['Blood group'])

    assert fields == [
        {'label': 'Name', 'value': 'Arif Javaid'},
        {'label': 'Blood group', 'value': ''},
    ]


def test_extracts_label_followed_by_value_on_next_line():
    fields = _fields_from_lines(['Name', 'Arif Javaid'], [])

    assert fields == [{'label': 'Name', 'value': 'Arif Javaid'}]


def test_extracts_student_card_row_fields():
    fields = _fields_from_lines([
        'Name : Chiaki Sato',
        'ID : 123-456-7890',
        'Email : hello@reallygreatsite.com',
        'Address : 123 Anywhere St,',
        'Any City',
    ], [])

    assert {'label': 'Name', 'value': 'Chiaki Sato'} in fields
    assert {'label': 'Student ID', 'value': '123-456-7890'} in fields
    assert {'label': 'Email', 'value': 'hello@reallygreatsite.com'} in fields
    assert {'label': 'Address', 'value': '123 Anywhere St, Any City'} in fields


def test_suppresses_header_noise_and_extracts_card_fields():
    fields = _fields_from_lines([
        '& Hanovar and Tyke',
        'Elementary School S NT',
        'STUDENT ID CARD',
        'Student ID : ID CARD +123-456-7890',
        'edt.',
        'Y Had Name : Alfredo Torres',
        'D.O.B : 05 March 2013',
        'Address : 123 Anywhere St.',
        'Any City',
    ], [])

    assert fields == [
        {'label': 'Student ID', 'value': '123-456-7890'},
        {'label': 'Name', 'value': 'Alfredo Torres'},
        {'label': 'Date of birth', 'value': '05 March 2013'},
        {'label': 'Address', 'value': '123 Anywhere St. Any City'},
    ]


def test_normalizes_real_card_dob_id_and_address():
    fields = _fields_from_lines([
        'Student ID',
        'Ww +123-456-7890',
        'IS March 2013',
        '123 Anywhere St., Any City',
        'NNO.',
    ], [])

    assert {'label': 'Student ID', 'value': '123-456-7890'} in fields
    assert {'label': 'Address', 'value': '123 Anywhere St., Any City'} in fields


def test_normalizes_noisy_real_card_values():
    fields = _fields_from_lines([
        '5 «',
        'Ww',
        'Student ID',
        '+123-456-7890',
        'IS March 2013',
        '123 Anywhere St., Any City',
        'NNO.',
    ], [])

    assert {'label': 'Student ID', 'value': '123-456-7890'} in fields
    assert {'label': 'Date of birth', 'value': '05 March 2013'} in fields
    assert {'label': 'Address', 'value': '123 Anywhere St., Any City'} in fields


def test_extracts_sample_card_horizontal_rows():
    lines = [
        'Name : Chiaki Sato',
        'Student ID : 123-456-7890',
        'D.O.B : 05 March 2013',
    ]
    fields = _fields_from_lines(lines, ['Email', 'Address'])

    assert fields == [
        {'label': 'Name', 'value': 'Chiaki Sato'},
        {'label': 'Student ID', 'value': '123-456-7890'},
        {'label': 'Date of birth', 'value': '05 March 2013'},
        {'label': 'Email', 'value': ''},
        {'label': 'Address', 'value': ''},
    ]