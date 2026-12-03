import { lazy } from "react";
import { createHashRouter } from "react-router";
import AppShell from "./components/layout/AppShell.jsx";
import RequireAuth from "./components/layout/RequireAuth.jsx";
import FlightDetailsPage from "./pages/FlightDetailsPage.jsx";
import FlightsPage from "./pages/FlightsPage.jsx";
import HomePage from "./pages/HomePage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";
import SignupPage from "./pages/SignupPage.jsx";

// Pages that are not needed on the first screen are loaded on demand (React.lazy + Suspense in AppShell).
const AboutPage = lazy(() => import("./pages/AboutPage.jsx"));
const BookingPage = lazy(() => import("./pages/BookingPage.jsx"));
const TripsPage = lazy(() => import("./pages/trips/TripsPage.jsx"));
const TripFormPage = lazy(() => import("./pages/trips/TripFormPage.jsx"));
const TripDetailsPage = lazy(() => import("./pages/trips/TripDetailsPage.jsx"));
const JoinTripPage = lazy(() => import("./pages/trips/JoinTripPage.jsx"));
const DashboardPage = lazy(() => import("./pages/DashboardPage.jsx"));
const ProfileLayout = lazy(() => import("./pages/profile/ProfileLayout.jsx"));
const ProfileOverview = lazy(() => import("./pages/profile/ProfileOverview.jsx"));
const MyBookingsPage = lazy(() => import("./pages/profile/MyBookingsPage.jsx"));
const BoardingPassPage = lazy(() => import("./pages/profile/BoardingPassPage.jsx"));
const FavoritesPage = lazy(() => import("./pages/profile/FavoritesPage.jsx"));
const CalendarPage = lazy(() => import("./pages/CalendarPage.jsx"));
const RadarPage = lazy(() => import("./pages/RadarPage.jsx"));
const FollowPage = lazy(() => import("./pages/FollowPage.jsx"));
const SettingsPage = lazy(() => import("./pages/SettingsPage.jsx"));
const SavedPage = lazy(() => import("./pages/SavedPage.jsx"));
const OfflinePage = lazy(() => import("./pages/OfflinePage.jsx"));

// Hash routes (#/flights/…) work on GitHub Pages without server rewrites and offline from the cache.
export const router = createHashRouter([
  {
    path: "/",
    element: <AppShell />,
    children: [
      { index: true, element: <HomePage /> },
      { path: "about", element: <AboutPage /> },
      { path: "login", element: <LoginPage /> },
      { path: "signup", element: <SignupPage /> },
      {
        path: "flights",
        children: [
          { index: true, element: <FlightsPage /> },
          { path: ":flightId", element: <FlightDetailsPage /> },
          { element: <RequireAuth />, children: [{ path: ":flightId/book", element: <BookingPage /> }] },
        ],
      },
      { path: "radar", element: <RadarPage /> },
      { path: "follow/:token", element: <FollowPage /> },
      { path: "settings", element: <SettingsPage /> },
      { path: "offline", element: <OfflinePage /> },
      { path: "favorites", element: <SavedPage /> }, // guests too (saved on this device)
      {
        // everything below needs an account
        element: <RequireAuth />,
        children: [
          {
            path: "trips",
            children: [
              { index: true, element: <TripsPage /> },
              { path: "new", element: <TripFormPage /> },
              { path: ":tripId", element: <TripDetailsPage /> },
              { path: ":tripId/edit", element: <TripFormPage /> },
            ],
          },
          { path: "join/:code", element: <JoinTripPage /> },
          { path: "dashboard", element: <DashboardPage /> },
          { path: "calendar", element: <CalendarPage /> },
          {
            path: "profile",
            element: <ProfileLayout />,
            children: [
              { index: true, element: <ProfileOverview /> },
              { path: "bookings", element: <MyBookingsPage /> },
              { path: "bookings/:bookingId", element: <BoardingPassPage /> },
              { path: "favorites", element: <FavoritesPage /> },
            ],
          },
        ],
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);
