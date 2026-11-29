import type { RouteObject } from 'react-router'
import { AppShell } from './AppShell'
import { DiscoverPage } from '@/features/spots/DiscoverPage'
import { SpotDetailsPage } from '@/features/spots/SpotDetailsPage'
import { CreateSpotPage, EditSpotPage } from '@/features/spots/SpotFormPage'
import { ActivitiesPage } from '@/features/activities/ActivitiesPage'
import { ActivityDetailsPage } from '@/features/activities/ActivityDetailsPage'
import { CreateActivityPage } from '@/features/activities/CreateActivityPage'
import { MessagesPage } from '@/features/messages/MessagesPage'
import { ConversationPage } from '@/features/messages/ConversationPage'
import { FriendsPage } from '@/features/friends/FriendsPage'
import { ProfilePage } from '@/features/profile/ProfilePage'
import { NotificationsPage } from '@/features/notifications/NotificationsPage'
import { NotFoundPage } from './NotFoundPage'
import { RequireAuth, RequireSessionOnly } from './RequireAuth'
import { SignInPage } from '@/features/auth/SignInPage'
import { AuthCallbackPage } from '@/features/auth/AuthCallbackPage'
import { OnboardingPage } from '@/features/auth/OnboardingPage'
import { EditProfilePage } from '@/features/profile/EditProfilePage'

/** One URL per page in spec §4.1. */
export const routes: RouteObject[] = [
  {
    element: <AppShell />,
    children: [
      // Public: browsing spots and activities (spec §3.1, §7.1).
      { index: true, element: <DiscoverPage /> },
      { path: 'spots/:spotId', element: <SpotDetailsPage /> },
      { path: 'activities', element: <ActivitiesPage /> },
      { path: 'activities/:activityId', element: <ActivityDetailsPage /> },
      { path: 'sign-in', element: <SignInPage /> },
      { path: 'auth/callback', element: <AuthCallbackPage /> },
      { element: <RequireSessionOnly />, children: [{ path: 'onboarding', element: <OnboardingPage /> }] },
      {
        element: <RequireAuth />,
        children: [
          { path: 'spots/new', element: <CreateSpotPage /> },
          { path: 'spots/:spotId/edit', element: <EditSpotPage /> },
          { path: 'activities/new', element: <CreateActivityPage /> },
          { path: 'messages', element: <MessagesPage /> },
          { path: 'messages/:conversationId', element: <ConversationPage /> },
          { path: 'friends', element: <FriendsPage /> },
          { path: 'profile', element: <ProfilePage /> },
          { path: 'profile/edit', element: <EditProfilePage /> },
          { path: 'notifications', element: <NotificationsPage /> },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
