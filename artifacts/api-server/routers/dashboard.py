from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from database import get_db
import models

router = APIRouter(prefix="/api")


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


def compute_months_completed(g: models.ChitGroup, db: Session) -> int:
    member_count = len(g.members)
    if member_count == 0:
        return 0
    completed = (
        db.query(models.Contribution.month_number)
        .filter(
            models.Contribution.group_id == g.id,
            models.Contribution.status == "paid",
        )
        .group_by(models.Contribution.month_number)
        .having(func.count(models.Contribution.member_id) >= member_count)
        .all()
    )
    return len(completed)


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


@router.get("/dashboard/summary")
def get_dashboard_summary(db: Session = Depends(get_db)):
    groups = db.query(models.ChitGroup).filter(models.ChitGroup.status != "archived").all()
    total_groups = len(groups)
    active_groups = sum(1 for g in groups if g.status == "active")

    total_members = db.query(func.count(models.Member.id)).scalar() or 0

    total_collected = (
        db.query(func.sum(models.Contribution.amount_paid))
        .filter(models.Contribution.status == "paid")
        .scalar()
        or 0.0
    )

    pending_this_month = (
        db.query(func.sum(models.Contribution.amount_paid))
        .filter(models.Contribution.status.in_(["pending", "overdue"]))
        .scalar()
        or 0.0
    )

    from datetime import datetime
    current_month = datetime.utcnow().month
    auctions_this_month = (
        db.query(func.count(models.Auction.id))
        .filter(models.Auction.date.like(f"%-{current_month:02d}-%"))
        .scalar()
        or 0
    )

    recent_contributions = (
        db.query(models.Contribution)
        .order_by(models.Contribution.created_at.desc())
        .limit(5)
        .all()
    )

    active_group_objects = [g for g in groups if g.status == "active"]
    upcoming_groups = sorted(
        active_group_objects,
        key=lambda g: g.months_completed
    )[:5]

    return {
        "total_groups": total_groups,
        "active_groups": active_groups,
        "total_members": total_members,
        "total_collected": float(total_collected),
        "pending_this_month": float(pending_this_month),
        "auctions_this_month": auctions_this_month,
        "recent_contributions": [contrib_to_dict(c) for c in recent_contributions],
        "upcoming_auctions": [group_to_dict(g, db) for g in upcoming_groups],
    }
