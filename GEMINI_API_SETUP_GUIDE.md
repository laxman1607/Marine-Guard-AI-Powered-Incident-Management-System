# Gemini API Testing & Setup Guide

## Step 1: Test Your API Key

1. **Open the test file** in your browser:
   ```
   Open: frontend/test-gemini-api.html
   ```
   Just double-click the file to open it in your browser.

2. **Get your API key**:
   - Go to https://aistudio.google.com/app/apikey
   - Click "Create API Key"
   - Copy the generated key

3. **Test the key**:
   - Paste your API key in the test page
   - Click "Test API Key"
   - Wait for the result

### Expected Results:

✅ **Success**: You'll see a green box with "API Test Successful!" and the AI's response

❌ **Failure**: You'll see a red box with error details and troubleshooting steps

## Step 2: Add API Key to Your Project

Once the test is successful:

1. **Open the file**: `frontend/.env`

2. **Replace the placeholder**:
   ```env
   VITE_GEMINI_API_KEY=YOUR_ACTUAL_API_KEY_HERE
   ```
   
   Example:
   ```env
   VITE_GEMINI_API_KEY=AIzaSyDGUPks_63NSPb5ZybRW2jD4yqWKfY7DTs
   ```

3. **Save the file**

4. **Restart your development server**:
   - Stop the current server (Ctrl+C)
   - Start it again:
     ```bash
     cd frontend
     npm run dev
     ```

## Step 3: Test in the Application

1. **Login to your application** as any user

2. **Navigate to Policy Analysis**:
   - For Researcher: Dashboard → Policy Analysis tab
   - For Policy Maker: Dashboard → Policy Analysis tab

3. **Enter a test scenario**:
   ```
   A cargo ship discharged 500 liters of plastic waste 20km from a marine protected area. What are the policy violations?
   ```

4. **Click "Analyze with Gemini AI"**

5. **Wait for results** (should take 5-10 seconds)

## Troubleshooting

### Error: "API key not valid"
- Check if you copied the full API key
- Ensure no extra spaces before/after the key
- Verify the key is enabled in Google AI Studio
- Try creating a new API key

### Error: "Network Error"
- Check your internet connection
- Verify firewall isn't blocking Google APIs
- Try disabling browser extensions

### Error: "Quota exceeded"
- You've hit the free tier limit
- Wait 24 hours or upgrade your API plan
- Check usage at: https://aistudio.google.com/app/apikey

### No response or timeout
- The prompt might be too long
- Try a shorter, simpler prompt
- Check if Gemini API is down: https://status.cloud.google.com/

## API Limits (Free Tier)

- **Rate Limit**: 15 requests per minute
- **Daily Quota**: 1,500 requests per day
- **Token Limit**: ~32,000 tokens per request

For production use, consider upgrading to a paid plan.

## Security Notes

⚠️ **Important**:
- Never commit `.env` file to Git (it's already in `.gitignore`)
- Don't share your API key publicly
- Rotate keys regularly
- For production, use environment variables, not hardcoded keys

## Alternative: Backend Proxy (Recommended for Production)

Instead of exposing the API key in frontend, create a backend endpoint:

1. Add to `backend_/app/routers/policies.py`:
   ```python
   @router.post("/analyze-with-gemini")
   async def analyze_with_gemini(scenario: str, current_user=Depends(get_current_user)):
       # Call Gemini API from backend
       # Return results
   ```

2. Update frontend to call your backend instead of Gemini directly

This keeps your API key secure on the server.

---

**Need Help?**
- Gemini API Docs: https://ai.google.dev/docs
- Get API Key: https://aistudio.google.com/app/apikey
- Google AI Studio: https://aistudio.google.com/
