// ignore_for_file: deprecated_member_use
import 'package:flutter/material.dart';

import 'theme/app_theme.dart';
import 'pages/home_page.dart';
import 'pages/about_page.dart';
import 'pages/privacy_page.dart';
import 'pages/contact_page.dart';
import 'pages/recording_page.dart';
import 'pages/courses_page.dart';
import 'pages/lessons_page.dart';
import 'pages/articles_page.dart';
import 'pages/games_page.dart';
import 'pages/tools_page.dart';
import 'pages/admin_dashboard_page.dart';
import 'pages/challenge_page.dart';
import 'pages/quiz_page.dart';
import 'pages/student_profile_page.dart';
import 'pages/checkout_page.dart';
import 'services/site_data_service.dart';
import 'services/auth_service.dart';
import 'package:flutter_web_plugins/url_strategy.dart';
import 'package:firebase_core/firebase_core.dart';
import 'firebase_options.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  usePathUrlStrategy();
  try {
    await Firebase.initializeApp(
      options: DefaultFirebaseOptions.currentPlatform,
    );
    AuthService.instance.init();
  } catch (e) {
    debugPrint("Firebase init status: $e");
  }
  await SiteDataService.instance.init();
  runApp(const EslamAtefApp());
}

class EslamAtefApp extends StatelessWidget {
  const EslamAtefApp({super.key});

  @override
  Widget build(BuildContext context) {
    return ValueListenableBuilder<ThemeMode>(
      valueListenable: AppThemeManager.themeModeNotifier,
      builder: (context, currentMode, child) {
        return MaterialApp(
          title: "Eslam Atef | Code & AI — تعليم علوم الحاسب والذكاء الاصطناعي",
          debugShowCheckedModeBanner: false,
          theme: AppTheme.lightTheme,
          darkTheme: AppTheme.darkTheme,
          themeMode: currentMode,
          initialRoute: '/',
          builder: (context, child) => child ?? const SizedBox.shrink(),
          onGenerateRoute: (settings) {
            final rawName = settings.name ?? '';
            final uri = Uri.tryParse(rawName) ?? Uri();
            final path = uri.path;

            Widget page;
            if (path == '/courses' || path.startsWith('/courses/')) {
              page = const CoursesPage();
            } else if (path == '/lessons' || path == '/curricula') {
              page = const LessonsPage();
            } else if (path == '/blog' ||
                path == '/articles' ||
                path.startsWith('/blog/') ||
                path.startsWith('/articles/')) {
              page = const ArticlesPage();
            } else if (path == '/games') {
              page = const GamesPage();
            } else if (path == '/tools') {
              page = const ToolsPage();
            } else if (path == '/challenge') {
              page = const WeeklyChallengePage();
            } else if (path == '/quiz') {
              page = const QuizPage();
            } else if (path == '/about') {
              page = const AboutPage();
            } else if (path == '/privacy') {
              page = const PrivacyPage();
            } else if (path == '/contact') {
              page = const ContactPage();
            } else if (path == '/recording') {
              page = const RecordingStudioPage();
            } else if (path == '/admin') {
              page = const AdminDashboardPage();
            } else if (path == '/profile') {
              page = const StudentProfilePage();
            } else if (path == '/checkout') {
              page = const CheckoutPage();
            } else {
              page = const HomePage();
            }

            return MaterialPageRoute(
              settings: settings,
              builder: (context) => Directionality(
                textDirection: TextDirection.rtl,
                child: page,
              ),
            );
          },
          routes: {
            '/': (context) => const Directionality(
              textDirection: TextDirection.rtl,
              child: HomePage(),
            ),
            '/courses': (context) => const Directionality(
              textDirection: TextDirection.rtl,
              child: CoursesPage(),
            ),
            '/lessons': (context) => const Directionality(
              textDirection: TextDirection.rtl,
              child: LessonsPage(),
            ),
            '/challenge': (context) => const Directionality(
              textDirection: TextDirection.rtl,
              child: WeeklyChallengePage(),
            ),
            '/quiz': (context) => const Directionality(
              textDirection: TextDirection.rtl,
              child: QuizPage(),
            ),
            '/about': (context) => const Directionality(
              textDirection: TextDirection.rtl,
              child: AboutPage(),
            ),
            '/privacy': (context) => const Directionality(
              textDirection: TextDirection.rtl,
              child: PrivacyPage(),
            ),
            '/contact': (context) => const Directionality(
              textDirection: TextDirection.rtl,
              child: ContactPage(),
            ),
            '/recording': (context) => const Directionality(
              textDirection: TextDirection.rtl,
              child: RecordingStudioPage(),
            ),
            '/admin': (context) => const Directionality(
              textDirection: TextDirection.rtl,
              child: AdminDashboardPage(),
            ),
            '/profile': (context) => const Directionality(
              textDirection: TextDirection.rtl,
              child: StudentProfilePage(),
            ),
            '/checkout': (context) => const Directionality(
              textDirection: TextDirection.rtl,
              child: CheckoutPage(),
            ),
            '/curricula': (context) => const Directionality(
              textDirection: TextDirection.rtl,
              child: LessonsPage(),
            ),
            '/blog': (context) => const Directionality(
              textDirection: TextDirection.rtl,
              child: ArticlesPage(),
            ),
            '/articles': (context) => const Directionality(
              textDirection: TextDirection.rtl,
              child: ArticlesPage(),
            ),
            '/games': (context) => const Directionality(
              textDirection: TextDirection.rtl,
              child: GamesPage(),
            ),
            '/tools': (context) => const Directionality(
              textDirection: TextDirection.rtl,
              child: ToolsPage(),
            ),
          },
        );
      },
    );
  }
}
