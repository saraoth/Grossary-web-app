# Security Specification - FreshRoot

## Data Invariants
1. **Products**: Must have a valid name, positive price, specific category (vegetables/fruits), and non-negative quantity.
2. **Orders**: Must belong to a customer (name/phone/address), contain at least one item, and have a non-negative total price.
3. **Admins**: Access to orders and product management is strictly restricted to users documented in the `admins` collection.

## The Dirty Dozen Payloads (Target: DENIED)
1. Creating an order with a pre-set 'delivered' status.
2. Creating an order without a `createdAt` timestamp.
3. Updating a product's name to an empty string.
4. Updating a product's price to a negative value.
5. Deleting a product as a non-admin.
6. Reading the `orders` collection as a non-admin.
7. Modifying a `createdAt` timestamp on an existing order.
8. Injection: Setting an order ID to a 200KB junk string.
9. Identity Spoofing: Setting `authorId` or similar (if we had it) to another user's UID.
10. State Shortcut: Updating an order directly from 'pending' to 'delivered' by a non-admin. (Admins can do it).
11. Reading PII: Reading another user's order details if orders weren't admin-only (here they are).
12. Creating a product with a 1MB string in one of the fields.
