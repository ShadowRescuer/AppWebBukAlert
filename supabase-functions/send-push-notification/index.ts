import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface NotificationPayload {
  title: string
  body: string
  data?: {
    [key: string]: any
  }
}

interface PushRequest {
  tokensByPlatform: {
    ios?: string[]
    android?: string[]
    web?: string[]
  }
  payload: NotificationPayload
}

serve(async (req) => {
  // Handle CORS
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { tokensByPlatform, payload }: PushRequest = await req.json()

    // Get Firebase server key from environment variables
    const firebaseServerKey = Deno.env.get('FIREBASE_SERVER_KEY')

    if (!firebaseServerKey) {
      throw new Error('FIREBASE_SERVER_KEY environment variable not set')
    }

    const notifications: Promise<Response>[] = []

    // Send notifications for each platform
    for (const [platform, tokens] of Object.entries(tokensByPlatform)) {
      if (!tokens || tokens.length === 0) continue

      // Group tokens in batches of 500 (FCM limit)
      const tokenBatches = []
      for (let i = 0; i < tokens.length; i += 500) {
        tokenBatches.push(tokens.slice(i, i + 500))
      }

      for (const tokenBatch of tokenBatches) {
        const fcmPayload = {
          registration_ids: tokenBatch,
          notification: {
            title: payload.title,
            body: payload.body,
            sound: 'default',
            badge: '1',
            click_action: 'FLUTTER_NOTIFICATION_CLICK'
          },
          data: payload.data || {},
          priority: 'high',
          android: {
            priority: 'high',
            notification: {
              sound: 'default',
              click_action: 'FLUTTER_NOTIFICATION_CLICK'
            }
          },
          apns: {
            payload: {
              aps: {
                sound: 'default',
                badge: 1,
                alert: {
                  title: payload.title,
                  body: payload.body
                },
                'mutable-content': 1
              }
            }
          }
        }

        const notification = fetch('https://fcm.googleapis.com/fcm/send', {
          method: 'POST',
          headers: {
            'Authorization': `key=${firebaseServerKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(fcmPayload)
        })

        notifications.push(notification)
      }
    }

    // Wait for all notifications to be sent
    const results = await Promise.allSettled(notifications)

    // Count successful and failed notifications
    let successCount = 0
    let failureCount = 0

    results.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        const response = result.value
        if (response.ok) {
          successCount++
        } else {
          failureCount++
          console.error(`Notification ${index} failed:`, response.status, response.statusText)
        }
      } else {
        failureCount++
        console.error(`Notification ${index} rejected:`, result.reason)
      }
    })

    return new Response(
      JSON.stringify({
        success: true,
        sent: successCount,
        failed: failureCount,
        message: `Sent ${successCount} notifications successfully, ${failureCount} failed`
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200
      }
    )

  } catch (error) {
    console.error('Error in send-push-notification function:', error)

    return new Response(
      JSON.stringify({
        success: false,
        error: error.message
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500
      }
    )
  }
})
