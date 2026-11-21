package in.blackship.app.ui.navigation

import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.navigation.NavHostController
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.navArgument
import in.blackship.app.ui.screens.*

sealed class Screen(val route: String) {
    object Splash : Screen("splash")
    object Onboarding : Screen("onboarding")
    object Auth : Screen("auth")
    object Home : Screen("home")
    object CreateRide : Screen("create_ride")
    object Discover : Screen("discover/{journeyId}") {
        fun createRoute(journeyId: String) = "discover/$journeyId"
    }
    object MatchDetail : Screen("match_detail/{matchId}") {
        fun createRoute(matchId: String) = "match_detail/$matchId"
    }
    object Requests : Screen("requests/{groupId}") {
        fun createRoute(groupId: String) = "requests/$groupId"
    }
    object GroupChat : Screen("group_chat/{groupId}") {
        fun createRoute(groupId: String) = "group_chat/$groupId"
    }
    object ActiveJourney : Screen("active_journey/{groupId}") {
        fun createRoute(groupId: String) = "active_journey/$groupId"
    }
    object FareSummary : Screen("fare_summary/{groupId}") {
        fun createRoute(groupId: String) = "fare_summary/$groupId"
    }
    object Profile : Screen("profile")
    object Savings : Screen("savings")
    object Settings : Screen("settings")
}

@Composable
fun BlackShipNavGraph(
    navController: NavHostController,
    startDestination: String = Screen.Splash.route,
    modifier: Modifier = Modifier
) {
    NavHost(
        navController = navController,
        startDestination = startDestination,
        modifier = modifier
    ) {
        composable(Screen.Splash.route) {
            SplashScreen(
                onNavigateToOnboarding = {
                    navController.navigate(Screen.Onboarding.route) {
                        popUpTo(Screen.Splash.route) { inclusive = true }
                    }
                },
                onNavigateToHome = {
                    navController.navigate(Screen.Home.route) {
                        popUpTo(Screen.Splash.route) { inclusive = true }
                    }
                }
            )
        }

        composable(Screen.Onboarding.route) {
            OnboardingScreen(
                onGetStarted = {
                    navController.navigate(Screen.Auth.route) {
                        popUpTo(Screen.Onboarding.route) { inclusive = true }
                    }
                }
            )
        }

        composable(Screen.Auth.route) {
            AuthScreen(
                onAuthSuccess = {
                    navController.navigate(Screen.Home.route) {
                        popUpTo(Screen.Auth.route) { inclusive = true }
                    }
                }
            )
        }

        composable(Screen.Home.route) {
            HomeScreen(
                onNavigateToCreateRide = { navController.navigate(Screen.CreateRide.route) },
                onNavigateToDiscover = { journeyId ->
                    navController.navigate(Screen.Discover.createRoute(journeyId))
                },
                onNavigateToGroupChat = { groupId ->
                    navController.navigate(Screen.GroupChat.createRoute(groupId))
                },
                onNavigateToProfile = { navController.navigate(Screen.Profile.route) },
                onNavigateToSavings = { navController.navigate(Screen.Savings.route) }
            )
        }

        composable(Screen.CreateRide.route) {
            CreateRideScreen(
                onNavigateBack = { navController.popBackStack() },
                onRidePublished = { journeyId ->
                    navController.navigate(Screen.Discover.createRoute(journeyId)) {
                        popUpTo(Screen.CreateRide.route) { inclusive = true }
                    }
                }
            )
        }

        composable(
            route = Screen.Discover.route,
            arguments = listOf(navArgument("journeyId") { type = NavType.StringType })
        ) { backStackEntry ->
            val journeyId = backStackEntry.arguments?.getString("journeyId") ?: return@composable
            DiscoverScreen(
                journeyId = journeyId,
                onNavigateBack = { navController.popBackStack() },
                onNavigateToMatchDetail = { matchId ->
                    navController.navigate(Screen.MatchDetail.createRoute(matchId))
                }
            )
        }

        composable(
            route = Screen.MatchDetail.route,
            arguments = listOf(navArgument("matchId") { type = NavType.StringType })
        ) { backStackEntry ->
            val matchId = backStackEntry.arguments?.getString("matchId") ?: return@composable
            MatchDetailScreen(
                matchId = matchId,
                onNavigateBack = { navController.popBackStack() },
                onNavigateToGroupChat = { groupId ->
                    navController.navigate(Screen.GroupChat.createRoute(groupId)) {
                        popUpTo(Screen.Home.route)
                    }
                }
            )
        }

        composable(
            route = Screen.GroupChat.route,
            arguments = listOf(navArgument("groupId") { type = NavType.StringType })
        ) { backStackEntry ->
            val groupId = backStackEntry.arguments?.getString("groupId") ?: return@composable
            GroupChatScreen(
                groupId = groupId,
                onNavigateBack = { navController.popBackStack() },
                onNavigateToRequests = { gId ->
                    navController.navigate(Screen.Requests.createRoute(gId))
                },
                onNavigateToActiveJourney = { gId ->
                    navController.navigate(Screen.ActiveJourney.createRoute(gId))
                }
            )
        }

        composable(
            route = Screen.Requests.route,
            arguments = listOf(navArgument("groupId") { type = NavType.StringType })
        ) { backStackEntry ->
            val groupId = backStackEntry.arguments?.getString("groupId") ?: return@composable
            RequestsScreen(
                groupId = groupId,
                onNavigateBack = { navController.popBackStack() }
            )
        }

        composable(
            route = Screen.ActiveJourney.route,
            arguments = listOf(navArgument("groupId") { type = NavType.StringType })
        ) { backStackEntry ->
            val groupId = backStackEntry.arguments?.getString("groupId") ?: return@composable
            ActiveJourneyScreen(
                groupId = groupId,
                onNavigateToFareSummary = { gId ->
                    navController.navigate(Screen.FareSummary.createRoute(gId)) {
                        popUpTo(Screen.Home.route)
                    }
                }
            )
        }

        composable(
            route = Screen.FareSummary.route,
            arguments = listOf(navArgument("groupId") { type = NavType.StringType })
        ) { backStackEntry ->
            val groupId = backStackEntry.arguments?.getString("groupId") ?: return@composable
            FareSummaryScreen(
                groupId = groupId,
                onNavigateToHome = {
                    navController.navigate(Screen.Home.route) {
                        popUpTo(0) { inclusive = true }
                    }
                }
            )
        }

        composable(Screen.Profile.route) {
            ProfileScreen(
                onNavigateBack = { navController.popBackStack() },
                onNavigateToSettings = { navController.navigate(Screen.Settings.route) },
                onNavigateToSavings = { navController.navigate(Screen.Savings.route) }
            )
        }

        composable(Screen.Savings.route) {
            SavingsScreen(
                onNavigateBack = { navController.popBackStack() }
            )
        }

        composable(Screen.Settings.route) {
            SettingsScreen(
                onNavigateBack = { navController.popBackStack() },
                onLogout = {
                    navController.navigate(Screen.Auth.route) {
                        popUpTo(0) { inclusive = true }
                    }
                }
            )
        }
    }
}
