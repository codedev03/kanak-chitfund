from datetime import datetime
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from database import get_db
import models

router = APIRouter(prefix="/api")


class MemberInput(BaseModel):
    name: str
    email: Optional[str] = None
    phone: Optional[str] = None


def member_to_dict(m: models.Member) -> dict:
    return {
        "id": m.id,
        "group_id": m.group_id,
        "name": m.name,
        "email": m.email,
        "phone": m.phone,
        "has_won": m.has_won,
        "created_at": m.created_at.isoformat() if m.created_at else None,
    }


@router.get("/groups/{group_id}/members")
def list_group_members(group_id: int, db: Session = Depends(get_db)):
    group = db.query(models.ChitGroup).filter(models.ChitGroup.id == group_id).first()
    if not group:
        raise HTTPException(status_code=404, detail="Group not found")
    return [member_to_dict(m) for m in group.members]


@router.post("/groups/{group_id}/members", status_code=201)
def add_group_member(group_id: int, body: MemberInput, db: Session = Depends(get_db)):
    group = db.query(models.ChitGroup).filter(models.ChitGroup.id == group_id).first()
    if not group:
        raise HTTPException(status_code=404, detail="Group not found")
    member = models.Member(
        group_id=group_id,
        name=body.name,
        email=body.email,
        phone=body.phone,
        has_won=False,
        created_at=datetime.utcnow(),
    )
    db.add(member)
    db.commit()
    db.refresh(member)
    return member_to_dict(member)


@router.delete("/groups/{group_id}/members/{member_id}", status_code=204)
def remove_group_member(group_id: int, member_id: int, db: Session = Depends(get_db)):
    member = (
        db.query(models.Member)
        .filter(models.Member.id == member_id, models.Member.group_id == group_id)
        .first()
    )
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")
    db.delete(member)
    db.commit()
