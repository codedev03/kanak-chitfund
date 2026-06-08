from datetime import datetime
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from database import get_db
import models

router = APIRouter(prefix="/api")


class ContributionInput(BaseModel):
    group_id: int
    member_id: int
    month_number: int
    amount_paid: float
    paid_on: Optional[str] = None
    status: Optional[str] = "paid"


class ContributionUpdate(BaseModel):
    amount_paid: Optional[float] = None
    paid_on: Optional[str] = None
    status: Optional[str] = None


def contrib_to_dict(c: models.Contribution) -> dict:
    return {
        "id": c.id,
        "group_id": c.group_id,
        "member_id": c.member_id,
        "member_name": c.member.name if c.member else "",
        "month_number": c.month_number,
        "amount_paid": c.amount_paid,
        "paid_on": c.paid_on,
        "status": c.status,
        "created_at": c.created_at.isoformat() if c.created_at else None,
    }


@router.get("/groups/{group_id}/contributions")
def list_group_contributions(group_id: int, db: Session = Depends(get_db)):
    group = db.query(models.ChitGroup).filter(models.ChitGroup.id == group_id).first()
    if not group:
        raise HTTPException(status_code=404, detail="Group not found")
    contributions = (
        db.query(models.Contribution)
        .filter(models.Contribution.group_id == group_id)
        .order_by(models.Contribution.month_number.desc(), models.Contribution.created_at.desc())
        .all()
    )
    return [contrib_to_dict(c) for c in contributions]


@router.post("/contributions", status_code=201)
def record_contribution(body: ContributionInput, db: Session = Depends(get_db)):
    group = db.query(models.ChitGroup).filter(models.ChitGroup.id == body.group_id).first()
    if not group:
        raise HTTPException(status_code=404, detail="Group not found")
    member = db.query(models.Member).filter(
        models.Member.id == body.member_id,
        models.Member.group_id == body.group_id
    ).first()
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")

    contribution = models.Contribution(
        group_id=body.group_id,
        member_id=body.member_id,
        month_number=body.month_number,
        amount_paid=body.amount_paid,
        paid_on=body.paid_on or datetime.utcnow().strftime("%Y-%m-%d"),
        status=body.status or "paid",
        created_at=datetime.utcnow(),
    )
    db.add(contribution)
    db.commit()
    db.refresh(contribution)
    return contrib_to_dict(contribution)


@router.patch("/contributions/{contribution_id}")
def update_contribution(contribution_id: int, body: ContributionUpdate, db: Session = Depends(get_db)):
    contribution = db.query(models.Contribution).filter(models.Contribution.id == contribution_id).first()
    if not contribution:
        raise HTTPException(status_code=404, detail="Contribution not found")
    if body.amount_paid is not None:
        contribution.amount_paid = body.amount_paid
    if body.paid_on is not None:
        contribution.paid_on = body.paid_on
    if body.status is not None:
        contribution.status = body.status
    db.commit()
    db.refresh(contribution)
    return contrib_to_dict(contribution)


@router.delete("/contributions/{contribution_id}", status_code=204)
def delete_contribution(contribution_id: int, db: Session = Depends(get_db)):
    contribution = db.query(models.Contribution).filter(models.Contribution.id == contribution_id).first()
    if not contribution:
        raise HTTPException(status_code=404, detail="Contribution not found")
    db.delete(contribution)
    db.commit()
