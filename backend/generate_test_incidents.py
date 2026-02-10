import os
import requests
import json
from pathlib import Path
import random
import time
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# API endpoint
API_BASE_URL = os.getenv("API_BASE_URL", "http://localhost:8000/api")

# Test user credentials
EMAIL = "test@example.com"
PASSWORD = "password123"  # Change to your test user password
TOKEN = None

# Sample incidents data
SAMPLE_INCIDENTS = [
    {
        "name": "Large plastic debris near coastal area",
        "description": "Found a significant amount of plastic waste including bottles, bags, and packaging materials washing up on the northern section of the beach. Appears to have accumulated over several days.",
        "latitude": 34.0522,
        "longitude": -118.2437,
        "image_filename": None,  # No image for this one
    },
    {
        "name": "Oil spill from fishing vessel",
        "description": "Observed a small to medium oil slick extending approximately 100m from a commercial fishing vessel. The oil appears to be engine oil with rainbow sheen visible on the water surface.",
        "latitude": 37.7749,
        "longitude": -122.4194,
        "image_filename": "test_files/cloudinary_test_7574.jpg",
    },
    {
        "name": "Chemical discharge near industrial area",
        "description": "Unusual discoloration and strong chemical odor in the water near the industrial park outflow. Several dead fish observed floating nearby. Possible unauthorized chemical discharge.",
        "latitude": 40.7128,
        "longitude": -74.0060,
        "image_filename": None,
    },
    {
        "name": "Fishing nets and gear debris",
        "description": "Large tangled mass of abandoned fishing nets, lines, and traps washed up on the shoreline. Poses danger to marine life and should be removed immediately.",
        "latitude": 32.7157,
        "longitude": -117.1611,
        "image_filename": None,
    },
    {
        "name": "Microplastic concentration",
        "description": "High concentration of microplastic particles observed in the sand along the shoreline. The plastic particles are small, multicolored, and appear to be widespread across the beach.",
        "latitude": 21.3069,
        "longitude": -157.8583,
        "image_filename": None,
    },
]

def login():
    """Login and get authentication token"""
    try:
        response = requests.post(
            f"{API_BASE_URL}/auth/login",
            json={"email": EMAIL, "password": PASSWORD},
        )
        response.raise_for_status()
        return response.json()["access_token"]
    except requests.RequestException as e:
        print(f"Login failed: {str(e)}")
        if hasattr(response, 'text'):
            print(f"Response: {response.text}")
        return None

def create_incident(incident_data, token):
    """Create a test incident"""
    try:
        # Create form data
        form_data = {
            "name": incident_data["name"],
            "description": incident_data["description"],
            "latitude": str(incident_data["latitude"]),
            "longitude": str(incident_data["longitude"]),
        }
        
        files = {}
        
        # Add image if available
        if incident_data["image_filename"] and os.path.exists(incident_data["image_filename"]):
            files = {
                "image": (
                    os.path.basename(incident_data["image_filename"]),
                    open(incident_data["image_filename"], "rb"),
                    "image/jpeg"
                )
            }
        
        # Send request
        response = requests.post(
            f"{API_BASE_URL}/incidents/classify",
            data=form_data,
            files=files,
            headers={"Authorization": f"Bearer {token}"}
        )
        response.raise_for_status()
        
        # Close the file if it was opened
        if "image" in files:
            files["image"][1].close()
            
        return response.json()
    except requests.RequestException as e:
        print(f"Failed to create incident: {str(e)}")
        if hasattr(response, 'text'):
            print(f"Response: {response.text}")
        return None

def generate_test_incidents():
    """Generate several test incidents"""
    # Login to get token
    token = login()
    if not token:
        print("Authentication failed, cannot create test incidents")
        return False
    
    print(f"Successfully logged in as {EMAIL}")
    
    # Create each sample incident
    for i, incident in enumerate(SAMPLE_INCIDENTS, 1):
        print(f"Creating incident {i}/{len(SAMPLE_INCIDENTS)}: {incident['name']}")
        result = create_incident(incident, token)
        
        if result:
            print(f"✅ Created incident: {result.get('incident_id')} - {result.get('incident_class')} (Severity: {result.get('severity')})")
        else:
            print("❌ Failed to create incident")
            
        # Add a delay to prevent rate limiting
        time.sleep(1)
    
    print("\nAll test incidents created successfully!")
    return True

if __name__ == "__main__":
    print("=== Marine Guard Test Incident Generator ===")
    generate_test_incidents()