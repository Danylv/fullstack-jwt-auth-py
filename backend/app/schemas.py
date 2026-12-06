from pydantic import BaseModel, ConfigDict, EmailStr, Field
from pydantic.alias_generators import to_camel


class CamelModel(BaseModel):
    model_config = ConfigDict(
        alias_generator=to_camel, populate_by_name=True, from_attributes=True
    )


class Credentials(CamelModel):
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)


class LoginData(CamelModel):
    email: str
    password: str


class UserOut(CamelModel):
    id: int
    email: EmailStr
    is_activated: bool


class AuthResponse(CamelModel):
    access_token: str
    user: UserOut
