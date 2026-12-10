from typing import Literal
from pydantic import BaseModel, Field


class LoginRequest(BaseModel):
    username: str
    password: str


class CardField(BaseModel):
    label: str
    value: str


class ExtractionSchema(BaseModel):
    card_type: Literal['student', 'office', 'other', 'not_a_card']
    fields: list[CardField]


class ExtractionResult(BaseModel):
    card_type: Literal['student', 'office', 'other', 'not_a_card']
    fields: list[CardField]


class UserResponse(BaseModel):
    username: str


class ExtraFieldsRequest(BaseModel):
    extra_fields: list[str] = Field(default_factory=list, max_length=20)
