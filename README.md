# Personal Wardrobe

**Your digital closet. Your personal style. Your outfits, organized.**

Personal Wardrobe is a cross-platform mobile application designed to help users organize their clothing, create outfits, discover styling combinations, and plan what to wear. It brings wardrobe management and outfit planning together in one convenient place.

## Overview

Managing clothes and deciding what to wear can become difficult when your wardrobe is not organized. Personal Wardrobe provides a digital space where users can keep track of their clothing, create outfits from items they already own, and plan looks for different occasions.

The application focuses on making everyday wardrobe management simple, organized, and enjoyable.


# Personal Wardrobe

A mobile application to organize your wardrobe, manage clothing items, and plan outfits.

## Download the App

- **Android:** [Download APK] https://github.com/Muzainah07/Personal-wardrobe/releases/download/v1.0.0/application-e22b08fd-0fd6-40c4-8add-1122c95cf3eb.apk
Download the APK, open it on your Android device, and follow the installation instructions.
- **iOS:** Coming soon.

## Features

### Digital Closet
- Add clothing items with photos and details.
- Organize clothes by category.
- View, edit, archive, and delete clothing items.
- Search, filter, and sort wardrobe items.
- Mark favorite clothing items.

### Outfit Management
- Create outfits using saved wardrobe items.
- View outfit details.
- Edit and delete saved outfits.
- Save outfit combinations for future use.

### Outfit Recommendations
- Explore outfit suggestions based on available wardrobe items.
- Discover combinations for different occasions.
- Use existing clothing and personal style preferences to guide suggestions.

### Outfit Planner
- Plan outfits for upcoming dates.
- Assign saved outfits to calendar dates.
- Update or remove planned outfits.
- Review previously planned outfits.

### Wardrobe Insights
- View wardrobe statistics and category breakdowns.
- Track available wardrobe and outfit information.
- Explore usage insights where sufficient data is available.

### User Account
- User authentication and onboarding.
- Personal profile management.
- Saved style preferences.
- User-specific wardrobe data.

## Technology Stack

| Area | Technology |
|---|---|
| Mobile application | React Native |
| Framework | Expo |
| Navigation | Expo Router |
| Programming language | JavaScript |
| Backend and database | Supabase |
| Authentication | Supabase Auth |
| Image storage | Supabase Storage |
| Data security | Supabase Row Level Security |

## Application Design

Personal Wardrobe uses a modern fashion-inspired interface with a consistent visual theme, intuitive navigation, and a focus on usability.

The design direction includes deep indigo, soft lavender, warm coral, and neutral backgrounds.

## Project Structure

The application follows a modular structure that separates screens, reusable components, application logic, and backend integration.

The project includes:
- Application screens and navigation.
- Shared UI components and theme.
- Wardrobe and outfit management logic.
- Recommendation and planning functionality.
- Supabase integration and database migrations.

## Getting Started

### Prerequisites

- Node.js and npm.
- Git.
- Expo Go on a compatible mobile device, or an appropriate development build.
- A Supabase project with the required database and storage configuration.

### Installation

Clone the repository:

```bash
git clone https://github.com/Muzainah07/Personal-wardrobe.git
```

Navigate to the project directory:

```bash
cd PersonalWardrobe
```

Install dependencies:

```bash
npm install
```

### Environment Configuration

Create a `.env` file in the project root using the variable names expected by the application.

For example:

```env
EXPO_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR-PUBLISHABLE-OR-ANON-KEY
```

**Important:** Use only the public client key intended for mobile applications. Never include a Supabase service-role key in the mobile application.

Configure your Supabase database, authentication, storage buckets, and required Row Level Security policies using the project's migrations and setup instructions.

### Run the Application

Start the Expo development server:

```bash
npx expo start
```

Scan the QR code using Expo Go on your mobile device.

For network troubleshooting, you can also try:

```bash
npx expo start --tunnel
```

## Security

- User data access is protected through Supabase Row Level Security.
- Authentication is managed through Supabase Auth.
- Private credentials must remain outside the application bundle.
- Environment files containing secrets must not be committed to Git.

## Future Improvements

Potential future enhancements include:
- More advanced outfit personalization.
- Additional wardrobe insights.
- Improved styling and outfit discovery.
- Wider app distribution and store availability.

## Project Status

Personal Wardrobe is an actively developed mobile application. Its core wardrobe, outfit management, recommendation, planning, and profile features have been implemented. Refer to the latest project release for the current verified status.

## Author

**Muzainah Faisal**

Computer Science Undergraduate

[GitHub Profile](https://github.com/Muzainah07)

---

*Personal Wardrobe - Make the most of what you own.*