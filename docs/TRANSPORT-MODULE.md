# Transport module

Owner → **Transport** tab: vehicles, drivers, assignments, period cash receive (% commission), vehicle maintenance, filtered ledger. All money posts to the company **CashWallet** via `TransportWalletLink`.

See implementation:
- `apps/api/src/routes/ownerTransport.ts`
- `apps/web/src/pages/owner/OwnerTransportPage.tsx`

After deploy: `npm run db:migrate:deploy -w @anantaone/api` (both `20261203160000_transport_module` and `20261203170000_transport_payout`). If overview/vehicles/drivers return **500** or **503**, the API is ahead of the database — run migrate (or full `bash scripts/hostinger/deploy.sh` on VPS).