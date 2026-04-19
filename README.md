# FreshRoot - Premium Produce E-Commerce

A minimalist e-commerce platform for selling fresh vegetables and fruits with dual currency support (EGP/USD).

## Firebase Setup Instructions (IMPORTANT)

Since this application uses a custom Firebase configuration, you **must** manually apply the security rules and set up your admin user to avoid "Permission Denied" errors.

### 1. Apply Security Rules
1. Open the [Firebase Console](https://console.firebase.google.com/).
2. Select your project: `fresh-harvest-73eed`.
3. Go to **Firestore Database** in the left sidebar.
4. Click on the **Rules** tab.
5. Delete the existing rules and paste the content of the `firestore.rules` file found in this repository.
6. Click **Publish**.

### 2. Set Up Admin Access
1. Visit the `/admin/login` page of your application.
2. Sign in with your Google account.
3. You will see an "Access Denied" message with your **UID** (User ID). Copy this ID.
4. Go back to the Firebase Console &gt; **Firestore Database** &gt; **Data**.
5. Create a new collection named `admins`.
6. Add a document where the **Document ID** is the UID you copied.
7. You don't need any fields in the document, but you can add `{ "role": "admin" }` just in case.
8. Refresh your application; you should now have access to the dashboard.

### 3. Database Indexes
If your products or orders don't appear after applying rules, check the browser console. Firebase may provide a link to create the necessary indexes for `orderBy` queries. Simply click the link and follow the prompts.

## Features
- **Clean Minimalism Design**: Modern, high-density UI.
- **Dual Currency**: Displays prices in both EGP and USD based on real-time-friendly formatting.
- **Admin Dashboard**: Integrated product and order management.
- **Responsive**: Fully optimized for mobile and desktop.
