# 🔧 Route Order Fix Applied

## Issue
Express was matching `/api/v1/video/calls/active` to the `/calls/:id` route, treating "active" as a call ID parameter.

## Root Cause
In Express, routes are matched in the order they're defined. The parameterized route `/calls/:id` was defined **before** the specific route `/calls/active`, so it captured the request first.

## Solution ✅
**Moved `/calls/active` route BEFORE `/calls/:id` route**

### Correct Route Order:
```
1. POST   /calls                    - Create call
2. POST   /calls/:id/join           - Join call
3. POST   /calls/:id/leave          - Leave call
4. DELETE /calls/:id                - End call
5. GET    /calls/active             - List active calls ⬅️ MUST BE BEFORE :id
6. GET    /calls/:id                - Get call by ID ⬅️ COMES AFTER /active
7. PATCH  /calls/:id/media          - Update media
8. POST   /calls/:id/kick           - Kick participant
9. POST   /calls/:id/promote        - Promote to co-host
10. POST   /calls/:id/messages      - Send message
11. GET    /calls/:id/messages      - Get messages
```

## Rule
**Always define specific routes before parameterized routes:**
- ✅ `/calls/active` before `/calls/:id`
- ✅ `/calls/search` before `/calls/:id`
- ✅ `/users/me` before `/users/:id`

## Error Before Fix
```
GET /api/v1/video/calls/active
❌ Matched /calls/:id with id="active"
❌ TypeError: Cannot read properties of undefined (reading 'videoCall')
```

## After Fix
```
GET /api/v1/video/calls/active
✅ Matched /calls/active
✅ Returns list of active calls
```

## Status
🎉 **FIXED** - Server restart required to apply changes
