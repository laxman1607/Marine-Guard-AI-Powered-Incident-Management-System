#!/usr/bin/env python
"""
End-to-end test script for Marine Pollution Detection system.
Simulates the entire flow from citizen incident reporting to cleanup.

This script mimics:
1. Creating a test user
2. Authenticating and getting access token
3. Uploading test images
4. Submitting incident reports
5. Processing images with YOLO detection
6. Saving annotated images locally
7. Querying the database for results
8. Cleanup of test data from MongoDB and Cloudinary
"""

import asyncio
import os
import sys
import json
import time
import logging
import requests
import uuid
from datetime import datetime
from pathlib import Path
import shutil
from pymongo import MongoClient
import cloudinary
import cloudinary.uploader
import cloudinary.api
from pprint import pprint

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
    handlers=[logging.StreamHandler(sys.stdout)]
)
logger = logging.getLogger("end_to_end_test")

# Configuration
BASE_URL = "http://localhost:8000"  # FastAPI backend URL
TEST_IMAGE_DIR = Path("test_files")  # Directory with test images
OUTPUT_DIR = Path("test_output")  # Directory to save annotated images
MONGODB_URI = "mongodb://localhost:27017"  # MongoDB connection URI
DB_NAME = "marine_pollution"  # MongoDB database name

# Test user credentials
TEST_USER = {
    "email": f"test_user_{uuid.uuid4().hex[:8]}@example.com",
    "password": "Test@password123",
    "name": "Test User"
}

# Test incident data template
TEST_INCIDENT = {
    "title": "Test Marine Pollution Incident",
    "description": "This is a test incident created by the end-to-end test script",
    "location": {
        "latitude": 19.0760,  # Mumbai coast coordinates
        "longitude": 72.8777
    },
    "severity": "medium",
    "pollution_type": "plastic",
    "date_observed": datetime.now().isoformat(),
    "reported_by": None  # Will be filled in after user creation
}

class EndToEndTest:
    """Class to manage the end-to-end testing flow"""
    
    def __init__(self):
        """Initialize the test environment"""
        self.access_token = None
        self.user_id = None
        self.test_incidents = []
        self.uploaded_images = []
        self.annotated_images = []
        self.mongo_client = None
        self.db = None
        
        # Create output directory if it doesn't exist
        OUTPUT_DIR.mkdir(exist_ok=True)
        
        # Initialize Cloudinary (will use env vars or settings from app config)
        try:
            # Try to import app settings
            sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
            from app.config import get_settings
            settings = get_settings()
            
            # Configure Cloudinary
            cloudinary.config(
                cloud_name=settings.cloudinary_cloud_name,
                api_key=settings.cloudinary_api_key,
                api_secret=settings.cloudinary_api_secret,
                secure=True
            )
            logger.info("Configured Cloudinary from app settings")
        except Exception as e:
            logger.warning(f"Could not load app settings: {e}")
            logger.warning("Make sure Cloudinary env variables are set")
    
    def connect_to_mongodb(self):
        """Connect to MongoDB database"""
        try:
            self.mongo_client = MongoClient(MONGODB_URI)
            self.db = self.mongo_client[DB_NAME]
            logger.info(f"Connected to MongoDB: {MONGODB_URI}, database: {DB_NAME}")
            return True
        except Exception as e:
            logger.error(f"Failed to connect to MongoDB: {e}")
            return False
    
    async def register_test_user(self):
        """Register a test user and return the user_id"""
        try:
            response = requests.post(
                f"{BASE_URL}/auth/register",
                json=TEST_USER
            )
            response.raise_for_status()
            user_data = response.json()
            self.user_id = user_data.get("id")
            logger.info(f"Created test user with ID: {self.user_id}")
            return True
        except Exception as e:
            logger.error(f"Failed to register test user: {e}")
            # Check if user already exists (409 Conflict)
            if getattr(e, "response", None) and getattr(e.response, "status_code", None) == 409:
                logger.info("User already exists, trying to authenticate instead")
                return await self.authenticate()
            return False
    
    async def authenticate(self):
        """Authenticate the test user and get access token"""
        try:
            response = requests.post(
                f"{BASE_URL}/auth/token",
                data={
                    "username": TEST_USER["email"],
                    "password": TEST_USER["password"]
                },
                headers={"Content-Type": "application/x-www-form-urlencoded"}
            )
            response.raise_for_status()
            token_data = response.json()
            self.access_token = token_data.get("access_token")
            
            # Get user ID if we don't have it yet
            if not self.user_id:
                me_response = requests.get(
                    f"{BASE_URL}/auth/me",
                    headers={"Authorization": f"Bearer {self.access_token}"}
                )
                me_response.raise_for_status()
                me_data = me_response.json()
                self.user_id = me_data.get("id")
            
            logger.info(f"Authenticated as user ID: {self.user_id}")
            return True
        except Exception as e:
            logger.error(f"Failed to authenticate: {e}")
            return False
    
    async def upload_test_images(self):
        """Upload test images to the system"""
        try:
            headers = {"Authorization": f"Bearer {self.access_token}"}
            
            # Find all images in the test directory
            image_files = list(TEST_IMAGE_DIR.glob("*.jpg")) + list(TEST_IMAGE_DIR.glob("*.png"))
            
            if not image_files:
                logger.warning(f"No test images found in {TEST_IMAGE_DIR}")
                
                # Create a demo image if no test images are found
                from PIL import Image
                import numpy as np
                
                # Create a simple synthetic image with a blue background and a black blob
                img = np.zeros((300, 500, 3), dtype=np.uint8)
                img[:, :] = [200, 150, 100]  # Brownish water
                img[100:200, 200:300] = [0, 0, 0]  # Black "oil spill"
                
                # Save the test image
                TEST_IMAGE_DIR.mkdir(exist_ok=True)
                demo_image_path = TEST_IMAGE_DIR / "demo_oil_spill.jpg"
                Image.fromarray(img).save(demo_image_path)
                image_files = [demo_image_path]
                logger.info(f"Created demo test image: {demo_image_path}")
            
            for image_path in image_files:
                # Upload the image
                with open(image_path, "rb") as f:
                    files = {"file": (image_path.name, f, "image/jpeg")}
                    response = requests.post(
                        f"{BASE_URL}/incidents/upload-image",
                        files=files,
                        headers=headers
                    )
                    response.raise_for_status()
                    image_data = response.json()
                    image_url = image_data.get("image_url")
                    self.uploaded_images.append({
                        "url": image_url,
                        "original_path": str(image_path),
                        "filename": image_path.name
                    })
                    logger.info(f"Uploaded image: {image_path.name} -> {image_url}")
            
            logger.info(f"Uploaded {len(self.uploaded_images)} test images")
            return True
        except Exception as e:
            logger.error(f"Failed to upload test images: {e}")
            return False
    
    async def create_test_incidents(self):
        """Create test incidents using the uploaded images"""
        try:
            headers = {
                "Authorization": f"Bearer {self.access_token}",
                "Content-Type": "application/json"
            }
            
            for i, image_data in enumerate(self.uploaded_images):
                # Create an incident for each uploaded image
                incident_data = TEST_INCIDENT.copy()
                incident_data["title"] = f"Test Incident {i+1}: {image_data['filename']}"
                incident_data["image_url"] = image_data["url"]
                incident_data["reported_by"] = self.user_id
                
                # Submit the incident
                response = requests.post(
                    f"{BASE_URL}/incidents/",
                    json=incident_data,
                    headers=headers
                )
                response.raise_for_status()
                created_incident = response.json()
                self.test_incidents.append(created_incident)
                logger.info(f"Created test incident: {created_incident.get('id')} with image {image_data['filename']}")
            
            logger.info(f"Created {len(self.test_incidents)} test incidents")
            return True
        except Exception as e:
            logger.error(f"Failed to create test incidents: {e}")
            return False
    
    async def wait_for_detection_processing(self, timeout=60):
        """
        Wait for the object detection to be processed
        This polls the API to check if annotated images are available
        """
        try:
            headers = {"Authorization": f"Bearer {self.access_token}"}
            start_time = time.time()
            processed_count = 0
            
            logger.info(f"Waiting for detection processing (timeout: {timeout}s)...")
            
            while processed_count < len(self.test_incidents) and time.time() - start_time < timeout:
                processed_count = 0
                
                for incident in self.test_incidents:
                    incident_id = incident.get("id")
                    response = requests.get(
                        f"{BASE_URL}/incidents/{incident_id}",
                        headers=headers
                    )
                    response.raise_for_status()
                    incident_data = response.json()
                    
                    # Check if detection has been processed
                    if incident_data.get("detection_results"):
                        if incident_data["detection_results"].get("annotated_image_url"):
                            processed_count += 1
                
                if processed_count < len(self.test_incidents):
                    logger.info(f"Processed {processed_count}/{len(self.test_incidents)} incidents, waiting...")
                    await asyncio.sleep(2)
            
            if processed_count < len(self.test_incidents):
                logger.warning(f"Not all incidents were processed within the timeout")
                logger.warning(f"Processed {processed_count}/{len(self.test_incidents)} incidents")
            else:
                logger.info(f"All {len(self.test_incidents)} incidents processed successfully")
            
            return processed_count > 0
        except Exception as e:
            logger.error(f"Error while waiting for detection processing: {e}")
            return False
    
    async def download_annotated_images(self):
        """Download annotated images from the incidents"""
        try:
            headers = {"Authorization": f"Bearer {self.access_token}"}
            
            for incident in self.test_incidents:
                incident_id = incident.get("id")
                response = requests.get(
                    f"{BASE_URL}/incidents/{incident_id}",
                    headers=headers
                )
                response.raise_for_status()
                incident_data = response.json()
                
                # Check if detection results and annotated image exist
                if (incident_data.get("detection_results") and 
                    incident_data["detection_results"].get("annotated_image_url")):
                    
                    # Download the annotated image
                    annotated_url = incident_data["detection_results"]["annotated_image_url"]
                    img_response = requests.get(annotated_url, stream=True)
                    
                    if img_response.status_code == 200:
                        # Save the image locally
                        local_filename = f"incident_{incident_id}_annotated.jpg"
                        local_path = OUTPUT_DIR / local_filename
                        
                        with open(local_path, "wb") as f:
                            for chunk in img_response.iter_content(chunk_size=8192):
                                f.write(chunk)
                        
                        self.annotated_images.append({
                            "incident_id": incident_id,
                            "url": annotated_url,
                            "local_path": str(local_path),
                            "detection_count": incident_data["detection_results"].get("detection_count", 0)
                        })
                        
                        logger.info(f"Downloaded annotated image for incident {incident_id}")
                        logger.info(f"Found {incident_data['detection_results'].get('detection_count', 0)} objects")
            
            logger.info(f"Downloaded {len(self.annotated_images)} annotated images")
            return True
        except Exception as e:
            logger.error(f"Failed to download annotated images: {e}")
            return False
    
    async def print_mongodb_records(self):
        """Print relevant MongoDB records for verification"""
        if not self.db:
            if not self.connect_to_mongodb():
                return False
        
        try:
            # Print incident records
            logger.info("--- MongoDB Incident Records ---")
            incidents = list(self.db.incidents.find({"reported_by": self.user_id}))
            for incident in incidents:
                logger.info(f"Incident: {incident['_id']} - {incident['title']}")
                if "detection_results" in incident and incident["detection_results"]:
                    logger.info(f"  Detection count: {incident['detection_results'].get('detection_count', 0)}")
                    if "detections" in incident["detection_results"]:
                        for det in incident["detection_results"]["detections"]:
                            logger.info(f"  - {det.get('class')}: {det.get('confidence')}")
            
            return True
        except Exception as e:
            logger.error(f"Error accessing MongoDB: {e}")
            return False
    
    async def cleanup_test_data(self, keep_local=True):
        """Clean up all test data from MongoDB and Cloudinary"""
        try:
            if not self.db:
                if not self.connect_to_mongodb():
                    return False
            
            # Delete incidents from MongoDB
            if self.user_id:
                result = self.db.incidents.delete_many({"reported_by": self.user_id})
                logger.info(f"Deleted {result.deleted_count} incidents from MongoDB")
            
            # Delete images from Cloudinary
            for image_data in self.uploaded_images + self.annotated_images:
                url = image_data.get("url", "")
                if "cloudinary" in url:
                    try:
                        # Extract public ID from URL
                        # URL format: https://res.cloudinary.com/{cloud_name}/image/upload/{transformations}/{public_id}.{format}
                        parts = url.split("/")
                        public_id_with_ext = parts[-1]
                        public_id = public_id_with_ext.split(".")[0]
                        
                        # Delete from Cloudinary
                        result = cloudinary.uploader.destroy(public_id)
                        logger.info(f"Deleted image from Cloudinary: {public_id}, result: {result}")
                    except Exception as e:
                        logger.warning(f"Could not delete Cloudinary image {url}: {e}")
            
            # Optionally delete local files
            if not keep_local:
                # Clean up the output directory
                for file_path in OUTPUT_DIR.glob("*"):
                    if file_path.is_file():
                        file_path.unlink()
                
                # Clean up demo test images if we created them
                demo_image = TEST_IMAGE_DIR / "demo_oil_spill.jpg"
                if demo_image.exists():
                    demo_image.unlink()
            
            logger.info("Test data cleanup completed")
            return True
        except Exception as e:
            logger.error(f"Error during cleanup: {e}")
            return False
    
    async def run_test(self):
        """Run the complete end-to-end test flow"""
        logger.info("=== Starting End-to-End Test Flow ===")
        
        # Step 1: Register test user (or authenticate if exists)
        if not await self.register_test_user():
            if not await self.authenticate():
                logger.error("Failed to register or authenticate test user")
                return False
        
        # Step 2: Upload test images
        if not await self.upload_test_images():
            logger.error("Failed to upload test images")
            return False
        
        # Step 3: Create test incidents
        if not await self.create_test_incidents():
            logger.error("Failed to create test incidents")
            return False
        
        # Step 4: Wait for detection processing
        if not await self.wait_for_detection_processing():
            logger.warning("Detection processing may not be complete")
            # Continue anyway as some may be processed
        
        # Step 5: Download annotated images
        if not await self.download_annotated_images():
            logger.error("Failed to download annotated images")
            return False
        
        # Step 6: Print MongoDB records
        await self.print_mongodb_records()
        
        logger.info("=== End-to-End Test Flow Completed Successfully ===")
        logger.info(f"Test user ID: {self.user_id}")
        logger.info(f"Created {len(self.test_incidents)} test incidents")
        logger.info(f"Processed {len(self.annotated_images)} annotated images")
        logger.info(f"Annotated images saved to: {OUTPUT_DIR}")
        
        return True

async def main():
    """Main entry point for the script"""
    test = EndToEndTest()
    success = await test.run_test()
    
    # Ask if the user wants to clean up test data
    cleanup = input("Do you want to clean up test data? (y/n): ").lower().strip() == "y"
    if cleanup:
        await test.cleanup_test_data()
        logger.info("Test data cleaned up")
    else:
        logger.info("Test data preserved for inspection")
    
    return 0 if success else 1

if __name__ == "__main__":
    try:
        sys.exit(asyncio.run(main()))
    except KeyboardInterrupt:
        print("\nTest interrupted by user")
        sys.exit(130)