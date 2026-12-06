from typing import Literal

from pydantic import BaseModel, Field

AllowedUiComponent = Literal[
    "accordion",
    "card",
    "data_table",
    "progress_bar",
    "stepper",
]


class StepperItem(BaseModel):
    label: str = Field(..., min_length=1, max_length=120)
    description: str | None = Field(default=None, max_length=240)
    status: Literal["completed", "current", "upcoming"] | None = None


class AccordionSectionItem(BaseModel):
    title: str = Field(..., min_length=1, max_length=140)
    content: str = Field(..., min_length=1, max_length=600)


class ProgressMetricItem(BaseModel):
    label: str = Field(..., min_length=1, max_length=120)
    value: float = Field(..., ge=0.0, le=100.0)
    caption: str | None = Field(default=None, max_length=160)


class UiDirectiveBlock(BaseModel):
    """Flat structured block mapped to one of the 5 approved enterprise-ui components."""

    component: AllowedUiComponent
    title: str = Field(..., min_length=1, max_length=160)
    subtitle: str | None = Field(default=None, max_length=240)
    badge: str | None = Field(default=None, max_length=60)
    items: list[str] = Field(default_factory=list, max_length=8)
    columns: list[str] = Field(default_factory=list, max_length=6)
    rows: list[list[str]] = Field(default_factory=list, max_length=10)
    steps: list[StepperItem] = Field(default_factory=list, max_length=8)
    sections: list[AccordionSectionItem] = Field(default_factory=list, max_length=6)
    metrics: list[ProgressMetricItem] = Field(default_factory=list, max_length=6)


class UiRenderDirective(BaseModel):
    """Structured UI rendering plan produced by the ui_render_directive agent."""

    should_render: bool = False
    summary_title: str | None = Field(default=None, max_length=140)
    blocks: list[UiDirectiveBlock] = Field(default_factory=list, max_length=2)
