# iMessage Account Setup

## Configure Your iMessage Account

To ensure messages are sent from **kathanshjain28@gmail.com**, follow these steps:

### 1. Set Up iMessage Account in Messages.app

1. Open **Messages.app** on your Mac
2. Go to **Messages** → **Settings** (or **Preferences**)
3. Click on the **iMessage** tab
4. Make sure **kathanshjain28@gmail.com** is:
   - ✅ Listed in "You can be reached for messages at:"
   - ✅ Checked/enabled
   - ✅ Set as your default account (if multiple accounts exist)

### 2. Verify Account Status

1. In Messages.app, go to **Messages** → **Settings** → **iMessage**
2. Check that your email shows as "Verified" or "Active"
3. If not verified, follow Apple's verification process

### 3. Test Your Setup

1. Send a test message from Messages.app to yourself or another contact
2. Verify the message shows as sent from **kathanshjain28@gmail.com**
3. If it shows a different account, change your default in Messages settings

### 4. Grant Full Disk Access

**Critical**: The bridge needs Full Disk Access to read and send messages:

1. Open **System Settings** → **Privacy & Security** → **Full Disk Access**
2. Click the **"+"** button
3. Add:
   - **Terminal.app** (or your terminal app)
   - **Cursor** (or your IDE)
4. Restart your terminal/IDE after granting access

### 5. Start the Bridge

Once your iMessage account is configured:

```bash
cd backend
./start.sh
```

## How It Works

- The iMessage SDK automatically uses your **default iMessage account** configured in Messages.app
- All bot responses will be sent from **kathanshjain28@gmail.com** (your default account)
- The bridge reads incoming messages and forwards them to the bot
- Bot responses are sent back through your iMessage account

## Troubleshooting

### Messages not sending from correct account

1. Check Messages.app settings to ensure kathanshjain28@gmail.com is default
2. Restart Messages.app
3. Restart the bridge service

### "Full Disk Access" errors

- Grant Full Disk Access in System Settings
- Restart terminal/IDE after granting
- Make sure you added the correct applications

### Messages not appearing

- Ensure Messages.app is running
- Check that iMessage is enabled in Messages settings
- Verify your account is active and verified
