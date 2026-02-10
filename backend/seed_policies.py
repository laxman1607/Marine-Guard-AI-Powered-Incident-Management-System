"""
Script to seed the database with marine policies and create policy maker account
Uses credentials: policy@policy.com / hello@123
"""
import asyncio
import sys
from datetime import datetime, timedelta

try:
    from motor.motor_asyncio import AsyncIOMotorClient
except ImportError:
    print("ERROR: 'motor' package is not installed.")
    print("Please install it using: pip install motor")
    sys.exit(1)

from app.config import get_settings
from app.core_security import get_password_hash

async def seed_database():
    """Seed database with policy maker account and marine policies"""
    settings = get_settings()
    
    print("Connecting to MongoDB...")
    try:
        client = AsyncIOMotorClient(settings.mongodb_uri, serverSelectionTimeoutMS=5000)
        # Test the connection
        await client.admin.command('ping')
        print("✓ Connected to MongoDB successfully")
    except Exception as e:
        print(f"✗ Failed to connect to MongoDB: {e}")
        print("\nPlease ensure MongoDB is running and accessible.")
        print("If using MongoDB Atlas, check your internet connection and firewall settings.")
        return
    
    db = client[settings.database_name]
    users_collection = db["users"]
    policies_collection = db["policies"]
    
    # 1. Create policy maker account
    print("\n=== Creating Policy Maker Account ===")
    policy_maker_email = "policy@policy.com"
    
    existing_policy_maker = await users_collection.find_one({"email": policy_maker_email})
    
    if existing_policy_maker:
        print(f"✓ Policy maker account already exists: {policy_maker_email}")
        policy_maker_id = str(existing_policy_maker["_id"])
    else:
        policy_maker_user = {
            "email": policy_maker_email,
            "hashed_password": get_password_hash("hello@123"),
            "display_name": "Marine Policy Maker",
            "role": "policy_maker",
            "organization": "Marine Policy Department",
            "created_at": datetime.utcnow(),
        }
        
        result = await users_collection.insert_one(policy_maker_user)
        policy_maker_id = str(result.inserted_id)
        print(f"✓ Created policy maker account: {policy_maker_email}")
        print(f"  Password: hello@123")
        print(f"  User ID: {policy_maker_id}")
    
    # 2. Seed marine policies
    print("\n=== Seeding Marine Policies ===")
    
    policies = [
        {
            "title": "MARPOL 73/78 - International Convention for the Prevention of Pollution from Ships",
            "description": "Comprehensive international treaty preventing marine pollution by ships from operational or accidental causes. Covers oil, chemicals, sewage, garbage, and air emissions.",
            "category": "international",
            "status": "active",
            "implementation_date": datetime(1983, 10, 2),
            "target_date": None,
            "compliance_rate": 87.5,
            "budget_allocated": 250000000,
            "enforcement_mechanism": "Port State Control inspections and flag state enforcement",
            "impact_level": "high",
            "tags": ["oil pollution", "ship waste", "international maritime", "IMO"],
            "created_by": policy_maker_id,
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow(),
        },
        {
            "title": "Single-Use Plastic Reduction Act 2024",
            "description": "Legislation banning single-use plastics in coastal regions and implementing strict penalties for marine plastic pollution. Targets reduction of 80% plastic waste by 2030.",
            "category": "national",
            "status": "active",
            "implementation_date": datetime(2024, 1, 1),
            "target_date": datetime(2030, 12, 31),
            "compliance_rate": 65.2,
            "budget_allocated": 50000000,
            "enforcement_mechanism": "Fines up to $50,000 for violations, mandatory cleanup programs",
            "impact_level": "high",
            "tags": ["plastic pollution", "waste management", "coastal protection"],
            "created_by": policy_maker_id,
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow(),
        },
        {
            "title": "Sustainable Fisheries Management Protocol",
            "description": "Regional protocol establishing sustainable fishing quotas, protected spawning zones, and monitoring systems to prevent overfishing and protect marine biodiversity.",
            "category": "regional",
            "status": "active",
            "implementation_date": datetime(2022, 6, 15),
            "target_date": datetime(2027, 6, 15),
            "compliance_rate": 72.3,
            "budget_allocated": 35000000,
            "enforcement_mechanism": "Satellite monitoring, vessel tracking, catch certification",
            "impact_level": "medium",
            "tags": ["overfishing", "biodiversity", "fisheries", "sustainable development"],
            "created_by": policy_maker_id,
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow(),
        },
        {
            "title": "Ocean Acidification Mitigation Framework",
            "description": "Comprehensive policy framework addressing ocean acidification through CO2 emission reduction targets, marine ecosystem monitoring, and coral reef restoration programs.",
            "category": "international",
            "status": "proposed",
            "implementation_date": None,
            "target_date": datetime(2026, 3, 1),
            "compliance_rate": 0.0,
            "budget_allocated": 180000000,
            "enforcement_mechanism": "Carbon pricing mechanisms, international cooperation agreements",
            "impact_level": "high",
            "tags": ["climate change", "ocean acidification", "coral reefs", "carbon emissions"],
            "created_by": policy_maker_id,
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow(),
        },
        {
            "title": "Marine Protected Areas Expansion Initiative",
            "description": "Policy to expand marine protected areas to cover 30% of territorial waters by 2030. Includes no-take zones, seasonal closures, and habitat restoration.",
            "category": "national",
            "status": "active",
            "implementation_date": datetime(2023, 4, 22),
            "target_date": datetime(2030, 4, 22),
            "compliance_rate": 45.8,
            "budget_allocated": 95000000,
            "enforcement_mechanism": "Coast guard patrols, satellite surveillance, community enforcement",
            "impact_level": "high",
            "tags": ["protected areas", "biodiversity", "habitat conservation", "marine reserves"],
            "created_by": policy_maker_id,
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow(),
        },
        {
            "title": "Coastal Industrial Wastewater Treatment Standards",
            "description": "Mandatory advanced treatment standards for industrial facilities within 50km of coastline. Requires real-time monitoring and quarterly audits.",
            "category": "local",
            "status": "active",
            "implementation_date": datetime(2023, 9, 1),
            "target_date": datetime(2028, 9, 1),
            "compliance_rate": 82.1,
            "budget_allocated": 28000000,
            "enforcement_mechanism": "Regular inspections, effluent testing, permit revocation",
            "impact_level": "medium",
            "tags": ["industrial pollution", "wastewater", "water quality", "coastal protection"],
            "created_by": policy_maker_id,
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow(),
        },
        {
            "title": "Ship Ballast Water Management Directive",
            "description": "International directive requiring ballast water treatment systems on all vessels to prevent invasive species transfer. Aligned with IMO Ballast Water Management Convention.",
            "category": "international",
            "status": "active",
            "implementation_date": datetime(2017, 9, 8),
            "target_date": None,
            "compliance_rate": 91.3,
            "budget_allocated": 120000000,
            "enforcement_mechanism": "Ship inspections, certification requirements, port state control",
            "impact_level": "medium",
            "tags": ["invasive species", "ballast water", "shipping", "biosecurity"],
            "created_by": policy_maker_id,
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow(),
        },
    ]
    
    # Insert policies
    inserted_count = 0
    updated_count = 0
    
    for policy in policies:
        # Check if policy already exists by title
        existing = await policies_collection.find_one({"title": policy["title"]})
        
        if existing:
            # Update existing policy
            await policies_collection.update_one(
                {"_id": existing["_id"]},
                {"$set": policy}
            )
            updated_count += 1
            print(f"  ↻ Updated: {policy['title'][:60]}...")
        else:
            # Insert new policy
            await policies_collection.insert_one(policy)
            inserted_count += 1
            print(f"  ✓ Created: {policy['title'][:60]}...")
    
    print(f"\n=== Summary ===")
    print(f"Policy Maker Account: policy@policy.com (Password: hello@123)")
    print(f"Policies Created: {inserted_count}")
    print(f"Policies Updated: {updated_count}")
    print(f"Total Policies: {inserted_count + updated_count}")
    
    # Create indexes for better performance
    print("\n=== Creating Database Indexes ===")
    await policies_collection.create_index("created_by")
    await policies_collection.create_index("category")
    await policies_collection.create_index("status")
    await policies_collection.create_index("tags")
    print("✓ Database indexes created")
    
    client.close()
    print("\n✓ Seeding completed successfully!")


if __name__ == "__main__":
    print("=" * 60)
    print("Marine Guard - Policy Database Seeding Script")
    print("=" * 60)
    
    try:
        asyncio.run(seed_database())
    except KeyboardInterrupt:
        print("\n\n✗ Seeding interrupted by user")
        sys.exit(1)
    except Exception as e:
        print(f"\n\n✗ Error during seeding: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
