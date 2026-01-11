# OOTD Push Notifications Setup Guide

This guide explains how to set up push notifications to remind users to post their OOTD and maintain their streaks.

## Overview

The notification system sends reminders to users who:
- Have an active streak (> 0 days)
- Haven't posted their OOTD today
- Have a registered Expo push token

Notifications are sent daily at a scheduled time (e.g., 9 PM) to encourage users to post before the day ends.

---

## Option 1: Supabase Edge Function + Cron (Recommended)

This is the recommended approach for production as it runs server-side and doesn't depend on the client app.

### Step 1: Create the Edge Function

Create a new Edge Function in your Supabase project:

```bash
# Navigate to your Supabase functions directory
cd supabase/functions

# Create new function
mkdir send-ootd-reminders
cd send-ootd-reminders
```

Create `index.ts`:

```typescript
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

serve(async (req) => {
  try {
    // Initialize Supabase client with service role key
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    console.log('Starting OOTD reminder job...');

    // Get today's date in UTC
    const today = new Date().toISOString().split('T')[0];
    console.log('Date:', today);

    // 1. Find all users with active streaks (current_streak > 0)
    const { data: usersWithStreaks, error: streaksError } = await supabase
      .from('user_ootd_streaks')
      .select('user_id, current_streak')
      .gt('current_streak', 0);

    if (streaksError) {
      console.error('Error fetching streaks:', streaksError);
      throw streaksError;
    }

    console.log(`Found ${usersWithStreaks?.length || 0} users with active streaks`);

    if (!usersWithStreaks || usersWithStreaks.length === 0) {
      return new Response(
        JSON.stringify({
          message: 'No users with active streaks found',
          sent: 0
        }),
        { headers: { 'Content-Type': 'application/json' } }
      );
    }

    // 2. Get users who already posted today
    const userIds = usersWithStreaks.map(u => u.user_id);
    const { data: postedToday, error: participationError } = await supabase
      .from('user_ootd_participation')
      .select('user_id')
      .eq('date', today)
      .in('user_id', userIds);

    if (participationError) {
      console.error('Error fetching participation:', participationError);
      throw participationError;
    }

    console.log(`${postedToday?.length || 0} users already posted today`);

    // 3. Filter to users who need reminders (haven't posted)
    const postedUserIds = new Set(postedToday?.map(p => p.user_id) || []);
    const needsReminder = usersWithStreaks.filter(
      u => !postedUserIds.has(u.user_id)
    );

    console.log(`${needsReminder.length} users need reminders`);

    if (needsReminder.length === 0) {
      return new Response(
        JSON.stringify({
          message: 'All users with streaks have posted today',
          sent: 0
        }),
        { headers: { 'Content-Type': 'application/json' } }
      );
    }

    // 4. Get push tokens for users who need reminders
    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('id, expo_push_token')
      .in('id', needsReminder.map(u => u.user_id))
      .not('expo_push_token', 'is', null);

    if (profilesError) {
      console.error('Error fetching profiles:', profilesError);
      throw profilesError;
    }

    console.log(`Found ${profiles?.length || 0} users with push tokens`);

    // 5. Send notifications
    let successCount = 0;
    let failCount = 0;

    for (const profile of profiles || []) {
      const user = needsReminder.find(u => u.user_id === profile.id);
      if (!user || !profile.expo_push_token) continue;

      try {
        const message = {
          to: profile.expo_push_token,
          sound: 'default',
          title: `Don't break your ${user.current_streak} day streak! 🔥`,
          body: 'Post your OOTD today to keep the streak alive',
          data: {
            screen: 'ootd',
            type: 'streak_reminder'
          },
        };

        const response = await fetch(EXPO_PUSH_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
          },
          body: JSON.stringify(message),
        });

        if (response.ok) {
          const result = await response.json();
          console.log(`Sent to ${profile.id}:`, result);
          successCount++;
        } else {
          console.error(`Failed to send to ${profile.id}:`, await response.text());
          failCount++;
        }
      } catch (error) {
        console.error(`Error sending to ${profile.id}:`, error);
        failCount++;
      }
    }

    console.log(`Notifications sent: ${successCount}, failed: ${failCount}`);

    return new Response(
      JSON.stringify({
        message: 'OOTD reminders sent',
        sent: successCount,
        failed: failCount,
        total: needsReminder.length
      }),
      { headers: { 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Fatal error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }
});
```

### Step 2: Deploy the Edge Function

```bash
# Deploy to Supabase
supabase functions deploy send-ootd-reminders
```

### Step 3: Set Up Cron Job

You can use Supabase's built-in `pg_cron` extension or an external service like GitHub Actions.

#### Option A: Using pg_cron (Recommended)

Run this SQL in your Supabase SQL Editor:

```sql
-- Enable pg_cron extension (if not already enabled)
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Schedule the function to run every day at 9 PM UTC (21:00)
SELECT cron.schedule(
  'send-ootd-reminders',
  '0 21 * * *', -- Cron expression: every day at 9 PM
  $$
  SELECT
    net.http_post(
      url := 'https://YOUR_PROJECT_ID.supabase.co/functions/v1/send-ootd-reminders',
      headers := jsonb_build_object(
        'Authorization', 'Bearer YOUR_ANON_KEY',
        'Content-Type', 'application/json'
      ),
      body := '{}'::jsonb
    );
  $$
);

-- View scheduled jobs
SELECT * FROM cron.job;

-- Unschedule (if needed)
-- SELECT cron.unschedule('send-ootd-reminders');
```

**Important:**
- Replace `YOUR_PROJECT_ID` with your actual Supabase project ID
- Replace `YOUR_ANON_KEY` with your Supabase anon/public key

#### Option B: Using GitHub Actions

Create `.github/workflows/ootd-reminders.yml`:

```yaml
name: Send OOTD Reminders

on:
  schedule:
    # Runs every day at 9 PM UTC (21:00)
    - cron: '0 21 * * *'
  workflow_dispatch: # Allows manual trigger

jobs:
  send-reminders:
    runs-on: ubuntu-latest
    steps:
      - name: Call Supabase Edge Function
        run: |
          curl -X POST \
            https://YOUR_PROJECT_ID.supabase.co/functions/v1/send-ootd-reminders \
            -H "Authorization: Bearer ${{ secrets.SUPABASE_ANON_KEY }}" \
            -H "Content-Type: application/json" \
            -d '{}'
```

Add `SUPABASE_ANON_KEY` to your GitHub repository secrets.

### Step 4: Test the Function

Test manually by calling the function:

```bash
curl -X POST \
  https://YOUR_PROJECT_ID.supabase.co/functions/v1/send-ootd-reminders \
  -H "Authorization: Bearer YOUR_ANON_KEY" \
  -H "Content-Type: application/json" \
  -d '{}'
```

---

## Option 2: Client-Side Local Notifications (Simpler, Less Reliable)

This approach uses Expo's local notification system. It's simpler but less reliable since it depends on the app being installed and the user granting permissions.

### Step 1: Set Up Notification Permissions

In your app's initialization (e.g., `App.tsx` or `_layout.tsx`):

```typescript
import * as Notifications from 'expo-notifications';

// Request notification permissions
async function registerForPushNotificationsAsync() {
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    console.log('Failed to get push notification permissions');
    return;
  }
}

// Call on app start
useEffect(() => {
  registerForPushNotificationsAsync();
}, []);
```

### Step 2: Schedule Daily Reminder

Add this to a settings screen or user profile:

```typescript
import * as Notifications from 'expo-notifications';

async function scheduleOOTDReminder() {
  // Cancel any existing reminders
  await Notifications.cancelAllScheduledNotificationsAsync();

  // Schedule daily notification at 9 PM
  await Notifications.scheduleNotificationAsync({
    content: {
      title: "Don't forget your OOTD! 👗",
      body: "Post your outfit of the day to keep your streak alive 🔥",
      sound: true,
      data: { screen: 'ootd' },
    },
    trigger: {
      hour: 21, // 9 PM
      minute: 0,
      repeats: true, // Repeat daily
    },
  });
}

// Call when user enables notifications
scheduleOOTDReminder();
```

### Step 3: Handle Notification Tap

Add notification response handler:

```typescript
import { useNavigation } from '@react-navigation/native';

useEffect(() => {
  const subscription = Notifications.addNotificationResponseReceivedListener(
    (response) => {
      const screen = response.notification.request.content.data?.screen;
      if (screen === 'ootd') {
        navigation.navigate('ootd');
      }
    }
  );

  return () => subscription.remove();
}, []);
```

---

## Notification Timing Recommendations

Consider your user base timezone when setting notification times:

- **Global audience**: Send at 9 PM UTC (covers most timezones during evening)
- **Specific timezone**: Adjust cron to match your primary user base
  - Example: 9 PM EST = `0 1 * * *` (UTC+5)
  - Example: 9 PM PST = `0 4 * * *` (UTC+8)

You can also send multiple notifications at different times:
- **Morning reminder**: 9 AM - "Good morning! Share your OOTD today"
- **Evening reminder**: 9 PM - "Don't break your streak! Post your OOTD"

---

## Monitoring & Debugging

### View Edge Function Logs

```bash
# View real-time logs
supabase functions logs send-ootd-reminders
```

Or in Supabase Dashboard:
1. Go to Edge Functions
2. Select `send-ootd-reminders`
3. View Logs tab

### Test Notifications

1. **Manual test**: Call the edge function directly
2. **Check streak**: Ensure you have a streak in `user_ootd_streaks`
3. **Check participation**: Ensure you haven't posted today in `user_ootd_participation`
4. **Verify token**: Check your `expo_push_token` is saved in `profiles` table

### Common Issues

**No notifications received:**
- Check Expo push token is valid in `profiles` table
- Verify user has an active streak
- Ensure user hasn't posted OOTD today
- Check Edge Function logs for errors
- Verify cron job is running (check `cron.job_run_details`)

**Notifications sent but not appearing:**
- Check device notification permissions
- Ensure app is registered for push notifications
- Test with Expo's push notification tool: https://expo.dev/notifications

---

## Next Steps

1. **Deploy the Edge Function** (Option 1 recommended)
2. **Set up the cron job** to run daily
3. **Test with your account** before enabling for all users
4. **Monitor logs** for the first few days
5. **Gather user feedback** on notification timing and frequency

---

## Future Enhancements

- **Personalized timing**: Allow users to set their preferred reminder time
- **Smart notifications**: Only send if user typically posts at this time
- **Streak milestones**: Send congratulations on 7-day, 30-day, 100-day streaks
- **Friend activity**: "5 of your friends posted OOTD today"
- **Winner notifications**: Notify yesterday's winner
