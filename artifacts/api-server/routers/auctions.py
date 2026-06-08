from datetime import datetime
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from database import get_db
import models

router = APIRouter(prefix="/api")


class AuctionInput(BaseModel):
    month_number: int
    winner_id: int
    auction_amount: float
    date: str
    notes: Optional[str] = None


def auction_to_dict(a: models.Auction) -> dict:
    return {
        "id": a.id,
        "group_id": a.group_id,
        "month_number": a.month_number,
        "winner_id": a.winner_id,
        "winner_name": a.winner.name if a.winner else "",
        "auction_amount": a.auction_amount,
        "date": a.date,
        "notes": a.notes,
        "created_at": a.created_at.isoformat() if a.created_at else None,
    }


@router.get("/groups/{group_id}/auctions")
def list_group_auctions(group_id: int, db: Session = Depends(get_db)):
    group = db.query(models.ChitGroup).filter(models.ChitGroup.id == group_id).first()
    if not group:
        raise HTTPException(status_code=404, detail="Group not found")
    auctions = (
        db.query(models.Auction)
        .filter(models.Auction.group_id == group_id)
        .order_by(models.Auction.month_number.desc())
        .all()
    )
    return [auction_to_dict(a) for a in auctions]


@router.post("/groups/{group_id}/auctions", status_code=201)
def record_auction(group_id: int, body: AuctionInput, db: Session = Depends(get_db)):
    group = db.query(models.ChitGroup).filter(models.ChitGroup.id == group_id).first()
    if not group:
        raise HTTPException(status_code=404, detail="Group not found")
    winner = db.query(models.Member).filter(
        models.Member.id == body.winner_id,
        models.Member.group_id == group_id
    ).first()
    if not winner:
        raise HTTPException(status_code=404, detail="Winner member not found in this group")

    auction = models.Auction(
        group_id=group_id,
        month_number=body.month_number,
        winner_id=body.winner_id,
        auction_amount=body.auction_amount,
        date=body.date,
        notes=body.notes,
        created_at=datetime.utcnow(),
    )
    db.add(auction)
    winner.has_won = True
    db.commit()
    db.refresh(auction)
    return auction_to_dict(auction)


@router.delete("/auctions/{auction_id}", status_code=204)
def delete_auction(auction_id: int, db: Session = Depends(get_db)):
    auction = db.query(models.Auction).filter(models.Auction.id == auction_id).first()
    if not auction:
        raise HTTPException(status_code=404, detail="Auction not found")
    db.delete(auction)
    db.commit()
