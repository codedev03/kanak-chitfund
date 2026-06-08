from datetime import datetime
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import func
from sqlalchemy.orm import Session
from database import get_db
import models

router = APIRouter(prefix="/api")


class ChitGroupInput(BaseModel):
    name: str
    contribution_amount: float
    total_amount: float
    duration_months: int
    start_date: str


class ChitGroupUpdate(BaseModel):
    name: Optional[str] = None
    contribution_amount: Optional[float] = None
    status: Optional[str] = None
    months_completed: Optional[int] = None


def compute_months_completed(g: models.ChitGroup, db: Session) -> int:
    member_count = len(g.members)
    if member_count == 0:
        return 0
    completed_months = (
        db.query(models.Contribution.month_number)
        .filter(
            models.Contribution.group_id == g.id,
            models.Contribution.status == "paid",
        )
        .group_by(models.Contribution.month_number)
        .having(func.count(models.Contribution.member_id) >= member_count)
        .all()
    )
    return len(completed_months)


def group_to_dict(g: models.ChitGroup, db: Session) -> dict:
    return {
        "id": g.id,
        "name": g.name,
        "contribution_amount": g.contribution_amount,
        "total_amount": g.total_amount,
        "duration_months": g.duration_months,
        "start_date": g.start_date,
        "status": g.status,
        "member_count": len(g.members),
        "months_completed": compute_months_completed(g, db),
        "created_at": g.created_at.isoformat() if g.created_at else None,
    }


@router.get("/groups")
def list_groups(status: Optional[str] = None, db: Session = Depends(get_db)):
    query = db.query(models.ChitGroup)
    if status == "archived":
        query = query.filter(models.ChitGroup.status == "archived")
    elif status == "all":
        pass
    else:
        query = query.filter(models.ChitGroup.status != "archived")
    groups = query.all()
    return [group_to_dict(g, db) for g in groups]


@router.post("/groups", status_code=201)
def create_group(body: ChitGroupInput, db: Session = Depends(get_db)):
    group = models.ChitGroup(
        name=body.name,
        contribution_amount=body.contribution_amount,
        total_amount=body.total_amount,
        duration_months=body.duration_months,
        start_date=body.start_date,
        status="active",
        months_completed=0,
        created_at=datetime.utcnow(),
    )
    db.add(group)
    db.commit()
    db.refresh(group)
    return group_to_dict(group, db)


@router.get("/groups/{group_id}")
def get_group(group_id: int, db: Session = Depends(get_db)):
    group = db.query(models.ChitGroup).filter(models.ChitGroup.id == group_id).first()
    if not group:
        raise HTTPException(status_code=404, detail="Group not found")
    return group_to_dict(group, db)


@router.patch("/groups/{group_id}")
def update_group(group_id: int, body: ChitGroupUpdate, db: Session = Depends(get_db)):
    group = db.query(models.ChitGroup).filter(models.ChitGroup.id == group_id).first()
    if not group:
        raise HTTPException(status_code=404, detail="Group not found")
    if body.name is not None:
        group.name = body.name
    if body.contribution_amount is not None:
        group.contribution_amount = body.contribution_amount
    if body.status is not None:
        group.status = body.status
    db.commit()
    db.refresh(group)
    return group_to_dict(group, db)


@router.delete("/groups/{group_id}", status_code=204)
def delete_group(group_id: int, db: Session = Depends(get_db)):
    group = db.query(models.ChitGroup).filter(models.ChitGroup.id == group_id).first()
    if not group:
        raise HTTPException(status_code=404, detail="Group not found")
    db.delete(group)
    db.commit()


@router.get("/groups/{group_id}/collection-status")
def get_collection_status(group_id: int, month_number: Optional[int] = None, db: Session = Depends(get_db)):
    group = db.query(models.ChitGroup).filter(models.ChitGroup.id == group_id).first()
    if not group:
        raise HTTPException(status_code=404, detail="Group not found")

    current_month = month_number if month_number is not None else (group.months_completed + 1)

    existing = (
        db.query(models.Contribution)
        .filter(
            models.Contribution.group_id == group_id,
            models.Contribution.month_number == current_month,
        )
        .all()
    )
    existing_by_member = {c.member_id: c for c in existing}

    def contrib_to_dict(c):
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

    def synthetic_pending(member):
        return {
            "id": -1,
            "group_id": group_id,
            "member_id": member.id,
            "member_name": member.name,
            "month_number": current_month,
            "amount_paid": group.contribution_amount,
            "paid_on": None,
            "status": "pending",
            "created_at": None,
        }

    all_members = group.members
    member_rows = []
    for m in all_members:
        if m.id in existing_by_member:
            member_rows.append(contrib_to_dict(existing_by_member[m.id]))
        else:
            member_rows.append(synthetic_pending(m))

    paid = [r for r in member_rows if r["status"] == "paid"]
    pending = [r for r in member_rows if r["status"] != "paid"]
    total_collected = sum(r["amount_paid"] for r in paid)
    expected_total = group.contribution_amount * len(all_members)

    return {
        "group_id": group_id,
        "month_number": current_month,
        "total_members": len(all_members),
        "paid_count": len(paid),
        "pending_count": len(pending),
        "total_collected": total_collected,
        "expected_total": expected_total,
        "members": member_rows,
    }
