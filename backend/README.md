# Reservation API

The API uses API Gateway HTTP API, an AWS Lambda function, and an on-demand DynamoDB table. It is separate from the React app and is not deployed automatically.

## Local UI preview

When VITE_BOOKING_API_URL is unset, npm run dev uses a clearly marked in-memory demo adapter. It does not send or persist personal information and is not a real reservation. The AWS API is used when the variable is set.

## Deploy to an AWS development account

Install and configure AWS SAM CLI, then run these commands from the repository root:

    sam build --template-file backend/template.yaml
    sam deploy --guided --template-file backend/template.yaml

Set AllowedOrigin to the exact frontend origin. The default is http://localhost:5173 for local preview. The deploy output BookingApiUrl is the API base URL.

Create .env.local at the repository root with:

    VITE_BOOKING_API_URL=https://your-api-id.execute-api.ap-northeast-1.amazonaws.com

Then run the frontend with npm run dev. Do not commit .env.local.

## API

- GET /availability?storeId=mori-studio-main&date=YYYY-MM-DD returns confirmed reservations overlapping the selected business date.
- POST /bookings validates the request, calculates its amount from server-side rates, and confirms it immediately.

Each one-hour booking writes the booking record and four 15-minute occupancy locks in one DynamoDB transaction. A conditional write on every lock makes overlapping requests fail atomically. The API returns 409 when another request has taken the same room/time. Repeated submissions with the same UUID idempotency key return the existing confirmation.

The DynamoDB table uses on-demand billing and server-side encryption. The Lambda role is limited to reading, querying, and transaction writes on this table. No AWS resources have been created by this code change.
