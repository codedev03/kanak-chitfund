from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from database import Base


class ChitGroup(Base):
    __tablename__ = "chit_groups"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    contribution_amount = Column(Float, nullable=False)
    total_amount = Column(Float, nullable=False)
    duration_months = Column(Integer, nullable=False)
    start_date = Column(String, nullable=False)
    status = Column(String, default="active")
    months_completed = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)

    members = relationship("Member", back_populates="group", cascade="all, delete-orphan")
    contributions = relationship("Contribution", back_populates="group", cascade="all, delete-orphan")
    auctions = relationship("Auction", back_populates="group", cascade="all, delete-orphan")


class Member(Base):
    __tablename__ = "members"

    id = Column(Integer, primary_key=True, index=True)
    group_id = Column(Integer, ForeignKey("chit_groups.id"), nullable=False)
    name = Column(String, nullable=False)
    email = Column(String, nullable=True)
    phone = Column(String, nullable=True)
    has_won = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    group = relationship("ChitGroup", back_populates="members")
    contributions = relationship("Contribution", back_populates="member", cascade="all, delete-orphan")
    auctions_won = relationship("Auction", back_populates="winner")


class Contribution(Base):
    __tablename__ = "contributions"

    id = Column(Integer, primary_key=True, index=True)
    group_id = Column(Integer, ForeignKey("chit_groups.id"), nullable=False)
    member_id = Column(Integer, ForeignKey("members.id"), nullable=False)
    month_number = Column(Integer, nullable=False)
    amount_paid = Column(Float, nullable=False)
    paid_on = Column(String, nullable=True)
    status = Column(String, default="pending")
    created_at = Column(DateTime, default=datetime.utcnow)

    group = relationship("ChitGroup", back_populates="contributions")
    member = relationship("Member", back_populates="contributions")


class Auction(Base):
    __tablename__ = "auctions"

    id = Column(Integer, primary_key=True, index=True)
    group_id = Column(Integer, ForeignKey("chit_groups.id"), nullable=False)
    month_number = Column(Integer, nullable=False)
    winner_id = Column(Integer, ForeignKey("members.id"), nullable=False)
    auction_amount = Column(Float, nullable=False)
    date = Column(String, nullable=False)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    group = relationship("ChitGroup", back_populates="auctions")
    winner = relationship("Member", back_populates="auctions_won")
