# Transport module

Owner → **Transport** tab: vehicles, drivers, assignments, period cash receive (% commission), vehicle maintenance, filtered ledger. All money posts to the company **CashWallet** via `TransportWalletLink`.

See implementation:
- `apps/api/src/routes/ownerTransport.ts`
- `apps/web/src/pages/owner/OwnerTransportPage.tsx`

After deploy: `npm run db:migrate:deploy -w @anantaone/api`