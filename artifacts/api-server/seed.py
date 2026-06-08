import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from datetime import datetime
from database import SessionLocal
import models


def seed_data():
    db = SessionLocal()
    try:
        if db.query(models.ChitGroup).count() > 0:
            return

        g1 = models.ChitGroup(
            name="Patel Family Chit",
            contribution_amount=5000.0,
            total_amount=60000.0,
            duration_months=12,
            start_date="2026-01-01",
            status="active",
            months_completed=5,
            created_at=datetime(2026, 1, 1),
        )
        g2 = models.ChitGroup(
            name="Office Friends Fund",
            contribution_amount=2000.0,
            total_amount=20000.0,
            duration_months=10,
            start_date="2026-03-01",
            status="active",
            months_completed=3,
            created_at=datetime(2026, 3, 1),
        )
        g3 = models.ChitGroup(
            name="Neighborhood Savings 2025",
            contribution_amount=3000.0,
            total_amount=36000.0,
            duration_months=12,
            start_date="2025-01-01",
            status="completed",
            months_completed=12,
            created_at=datetime(2025, 1, 1),
        )
        db.add_all([g1, g2, g3])
        db.flush()

        members_g1 = [
            models.Member(group_id=g1.id, name="Rajan Patel", email="rajan@example.com", phone="9876543210", has_won=True, created_at=datetime(2026, 1, 1)),
            models.Member(group_id=g1.id, name="Priya Patel", email="priya@example.com", phone="9876543211", has_won=False, created_at=datetime(2026, 1, 1)),
            models.Member(group_id=g1.id, name="Suresh Patel", email="suresh@example.com", phone="9876543212", has_won=True, created_at=datetime(2026, 1, 1)),
            models.Member(group_id=g1.id, name="Kavita Patel", email="kavita@example.com", phone="9876543213", has_won=False, created_at=datetime(2026, 1, 1)),
        ]
        members_g2 = [
            models.Member(group_id=g2.id, name="Arjun Sharma", email="arjun@example.com", phone="9812345678", has_won=True, created_at=datetime(2026, 3, 1)),
            models.Member(group_id=g2.id, name="Deepa Nair", email="deepa@example.com", phone="9812345679", has_won=False, created_at=datetime(2026, 3, 1)),
            models.Member(group_id=g2.id, name="Vikram Reddy", email="vikram@example.com", phone="9812345680", has_won=False, created_at=datetime(2026, 3, 1)),
        ]
        db.add_all(members_g1 + members_g2)
        db.flush()

        m1, m2, m3, m4 = members_g1
        ma1, ma2, ma3 = members_g2

        contribs = []
        for month in range(1, 6):
            for m in [m1, m2, m3, m4]:
                contribs.append(models.Contribution(
                    group_id=g1.id,
                    member_id=m.id,
                    month_number=month,
                    amount_paid=5000.0,
                    paid_on=f"2026-0{month}-05",
                    status="paid",
                    created_at=datetime(2026, month, 5),
                ))

        for month in range(1, 4):
            for m in [ma1, ma2, ma3]:
                status = "paid" if month < 3 else "pending"
                contribs.append(models.Contribution(
                    group_id=g2.id,
                    member_id=m.id,
                    month_number=month,
                    amount_paid=2000.0,
                    paid_on=f"2026-0{month + 2}-05" if status == "paid" else None,
                    status=status,
                    created_at=datetime(2026, month + 2, 5),
                ))
        db.add_all(contribs)

        auctions = [
            models.Auction(group_id=g1.id, month_number=1, winner_id=m1.id, auction_amount=58000.0, date="2026-01-28", notes="First draw", created_at=datetime(2026, 1, 28)),
            models.Auction(group_id=g1.id, month_number=2, winner_id=m3.id, auction_amount=57500.0, date="2026-02-28", notes="Second draw", created_at=datetime(2026, 2, 28)),
            models.Auction(group_id=g2.id, month_number=1, winner_id=ma1.id, auction_amount=19500.0, date="2026-03-30", notes="First draw", created_at=datetime(2026, 3, 30)),
        ]
        db.add_all(auctions)

        db.commit()
    except Exception as e:
        db.rollback()
        print(f"Seed error (non-fatal): {e}")
    finally:
        db.close()


if __name__ == "__main__":
    seed_data()
    print("Seeding complete.")
