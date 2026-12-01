import 'dart:async';
import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'auth_service.dart';
import '../data/fifty_challenges_data.dart';
import 'gamification_service.dart';

class SiteDataService extends ChangeNotifier {
  static final SiteDataService instance = SiteDataService._internal();
  SiteDataService._internal();

  // =========================================================================
  // 8 OFFICIAL COURSES OF ESLAM ATEF PLATFORM
  // =========================================================================
  static const List<Map<String, dynamic>> officialPlatformCourses = [
    {
      "id": "01_cs_fundamentals",
      "number": "01",
      "title": "البرمجة والذكاء الاصطناعي للأطفال | من الصفر للاحتراف",
      "titleEn": "Programming & AI for Kids | Zero to Hero",
      "category": "الكورس التأسيسي الشامل",
      "badge": "متاح الآن 🔥",
      "duration": "10 محاضرات (6 متاحة الآن)",
      "desc": "المدخل الشامل لفهم ما بداخل الكمبيوتر، كيفية عمل الإنترنت والشبكات، الأمان الرقمي، ومدخل الخوارزميات والبرمجة مع شروحات واختبارات تفاعلية.",
      "image": "assets/images/courses/course_01.png",
      "isPublished": true,
      "isPaid": false,
      "lessons": [],
    },
    {
      "id": "02_algorithms",
      "number": "02",
      "title": "كورس الخوارزميات والتفكير المنطقي",
      "titleEn": "Algorithms & Computational Thinking",
      "category": "تفكير حسابي ومنطقي",
      "badge": "قريباً ⏳",
      "duration": "12 محاضرة تطبيقية",
      "desc": "تطوير العقلية المنطقية والتفكير الحسابي، تفكيك المسائل المعقدة، خوارزميات البحث والترتيب، والتحضير لمسابقات البرمجة العالمية.",
      "image": "assets/images/courses/course_02.png",
      "isPublished": true,
      "isPaid": false,
      "lessons": [],
    },
    {
      "id": "03_scratch",
      "number": "03",
      "title": "كورس سكراتش وصناعة الألعاب",
      "titleEn": "Scratch Programming & Game Design",
      "category": "برمجة مرئية بالبلوكات",
      "badge": "قريباً ⏳",
      "duration": "12 محاضرة إبداعية",
      "desc": "مدخل البرمجة المرئية بالبلوكات، صناعة الرسوم المتحركة، القصص التفاعلية، وبرمجة ألعاب 2D ممتعة تبني التفكير المنطقي بلا تعقيد.",
      "image": "assets/images/courses/course_03.png",
      "isPublished": true,
      "isPaid": false,
      "lessons": [],
    },
    {
      "id": "04_python",
      "number": "04",
      "title": "كورس لغة بايثون للأطفال واليافعين",
      "titleEn": "Python Programming",
      "category": "لغات العصر البرمجية",
      "badge": "قريباً ⏳",
      "duration": "16 محاضرة تطبيقية",
      "desc": "الانتقال لكتابة الكود النصي الحقيقي، المتغيرات، الشروط، الحلقات، وبناء برامج وألعاب تفاعلية بمكتبات بايثون الشهيرة خطوة بخطوة.",
      "image": "assets/images/courses/course_04.png",
      "isPublished": true,
      "isPaid": false,
      "lessons": [],
    },
    {
      "id": "05_ai_tools",
      "number": "05",
      "title": "كورس أدوات وهندسة أوامر الذكاء الاصطناعي",
      "titleEn": "AI Tools & Prompt Engineering",
      "category": "تقنيات المستقبل",
      "badge": "قريباً ⏳",
      "duration": "10 محاضرات عملية",
      "desc": "احتراف استخدام نماذج الذكاء الاصطناعي التوليدي، كتابة الأوامر الفائقة (Prompt Engineering)، وتوظيف الـ AI في الدراسة والتصميم والابتكار.",
      "image": "assets/images/courses/course_05.png",
      "isPublished": true,
      "isPaid": false,
      "lessons": [],
    },
    {
      "id": "06_ai_agents",
      "number": "06",
      "title": "كورس وكلاء الذكاء الاصطناعي المستقلة",
      "titleEn": "AI Autonomous Agents",
      "category": "ذكاء اصطناعي متقدم",
      "badge": "قريباً ⏳",
      "duration": "12 محاضرة متقدمة",
      "desc": "فهم وبناء الأنظمة الذكية المستقلة التي تخطط وتنفذ المشاريع المعقدة بنفسها وكيفية توجيه الوكلاء الأذكياء لحل المشكلات.",
      "image": "assets/images/courses/course_06.png",
      "isPublished": true,
      "isPaid": false,
      "lessons": [],
    },
    {
      "id": "07_cybersecurity",
      "number": "07",
      "title": "كورس الأمان السيبراني والدفاع الرقمي",
      "titleEn": "Cybersecurity & Digital Defense",
      "category": "أمان وحماية الأنظمة",
      "badge": "قريباً ⏳",
      "duration": "10 محاضرات حية",
      "desc": "أسرار حماية البيانات، تشفير المعلومات، كشف محاولات الاختراق والتصيد الاحتيالي، وبناء درع أمني رقمي للجيل القادم.",
      "image": "assets/images/courses/course_07.png",
      "isPublished": true,
      "isPaid": false,
      "lessons": [],
    },
    {
      "id": "08_roblox_lua",
      "number": "08",
      "title": "كورس برمجة ألعاب روبلوكس بلغة Lua",
      "titleEn": "Roblox Coding with Lua",
      "category": "صناعة ألعاب 3D",
      "badge": "قريباً ⏳",
      "duration": "14 محاضرة ممتعة",
      "desc": "تعلم لغة البرمجة الحقيقية Lua داخل محرك Roblox Studio، بناء عوالم ثلاثية الأبعاد تفاعلية، برمجة آليات اللعب ونشر الألعاب عالمياً.",
      "image": "assets/images/courses/course_08.png",
      "isPublished": true,
      "isPaid": false,
      "lessons": [],
    },
  ];

  List<Map<String, dynamic>> _courses = [];
  List<Map<String, dynamic>> _lessons = [];
  List<Map<String, dynamic>> _lessonPlaylists = [];
  List<Map<String, dynamic>> _latestUpdates = [];
  Map<String, dynamic>? _weeklyChallenge;
  final List<Map<String, dynamic>> _quizQuestions = [];
  final List<Map<String, dynamic>> _recordingLessons = [];

  // Independent Categories: Course Categories vs Lesson Categories
  List<String> _courseCategories = [];
  List<String> _lessonCategories = [];

  // Articles (المقالات)
  List<Map<String, dynamic>> _articles = [];
  List<String> _articleCategories = [];

  // Modules for comprehensive Admin & Student systems
  List<Map<String, dynamic>> _interactiveQuizzes = [];
  List<Map<String, dynamic>> _quizSubmissions = [];
  List<Map<String, dynamic>> _weeklyChallenges = [];
  List<Map<String, dynamic>> _challengeSubmissions = [];
  List<Map<String, dynamic>> _members = [];
  List<Map<String, dynamic>> _notifications = [];

  bool _isInitialized = false;
  bool _adminListenersBound = false;
  StreamSubscription? _quizSubStream;
  StreamSubscription? _challSubStream;
  StreamSubscription? _membersStream;

  bool get isFirebaseReady => Firebase.apps.isNotEmpty;
  FirebaseFirestore get _firestore => FirebaseFirestore.instance;

  List<Map<String, dynamic>> get courses => _courses;
  List<Map<String, dynamic>> get lessons => _lessons;
  List<Map<String, dynamic>> get lessonPlaylists => _lessonPlaylists;
  List<Map<String, dynamic>> get latestUpdates => _latestUpdates;
  Map<String, dynamic>? get weeklyChallenge => _weeklyChallenge;
  List<Map<String, dynamic>> get quizQuestions => _quizQuestions;
  List<Map<String, dynamic>> get recordingLessons => _recordingLessons;
  List<String> get courseCategories => _courseCategories;
  List<String> get lessonCategories => _lessonCategories;
  List<Map<String, dynamic>> get articles => _articles;
  List<String> get articleCategories => _articleCategories;
  List<Map<String, dynamic>> get interactiveQuizzes => _interactiveQuizzes;
  List<Map<String, dynamic>> get quizSubmissions => _quizSubmissions;
  List<Map<String, dynamic>> get weeklyChallenges => _weeklyChallenges;
  List<Map<String, dynamic>> get challengeSubmissions => _challengeSubmissions;
  List<Map<String, dynamic>> get members => _members;
  List<Map<String, dynamic>> get notifications => _notifications;
  bool get isInitialized => _isInitialized;

  // Kids Course Sessions Custom Code (تعديل كود الجلسات)
  final Map<int, String> _kidsSessionCustomCodes = {};
  Map<int, String> get kidsSessionCustomCodes => _kidsSessionCustomCodes;
  String? getKidsSessionCustomCode(int lectureNumber) => _kidsSessionCustomCodes[lectureNumber];

  Future<void> init() async {
    if (_isInitialized) return;
    try {
      final prefs = await SharedPreferences.getInstance();

      // 1. Load Local Cache First (Instant startup with zero latency)
      final coursesStr = prefs.getString('site_courses');
      if (coursesStr != null) {
        _courses = List<Map<String, dynamic>>.from(jsonDecode(coursesStr));
      }
      // Ensure all 8 official courses exist with their full metadata
      final Set<String> existingCids = _courses.map((c) => (c['id'] ?? '').toString()).toSet();
      for (final off in officialPlatformCourses) {
        final cid = off['id'].toString();
        if (!existingCids.contains(cid)) {
          _courses.add(Map<String, dynamic>.from(off));
        } else {
          final idx = _courses.indexWhere((c) => c['id'] == cid);
          if (idx != -1) {
            _courses[idx]['title'] = off['title'];
            _courses[idx]['titleEn'] = off['titleEn'];
            _courses[idx]['image'] = off['image'];
            _courses[idx]['category'] = off['category'];
            _courses[idx]['desc'] = off['desc'];
            _courses[idx]['badge'] = off['badge'];
            _courses[idx]['number'] = off['number'];
            _courses[idx]['isPublished'] ??= true;
          }
        }
      }
      for (final c in _courses) {
        final clist = (c['lessons'] as List?) ?? [];
        for (final l in clist) {
          if (l is Map<String, dynamic>) _normalizeLesson(l);
        }
      }

      final lessonsStr = prefs.getString('site_lessons');
      if (lessonsStr != null) {
        _lessons = List<Map<String, dynamic>>.from(jsonDecode(lessonsStr));
      }
      for (final l in _lessons) {
        _normalizeLesson(l);
      }

      final plStr = prefs.getString('site_lesson_playlists');
      if (plStr != null) {
        _lessonPlaylists = List<Map<String, dynamic>>.from(jsonDecode(plStr));
      } else {
        _lessonPlaylists = [];
      }

      final cCatStr = prefs.getString('site_course_categories');
      if (cCatStr != null) {
        _courseCategories = List<String>.from(jsonDecode(cCatStr));
      } else {
        _courseCategories = ['برمجة الويب Full Stack', 'تطبيقات الهاتف Flutter', 'الذكاء الاصطناعي وتعلم الآلة', 'أساسيات علوم الحاسب CS'];
      }

      final lCatStr = prefs.getString('site_lesson_categories');
      if (lCatStr != null) {
        _lessonCategories = List<String>.from(jsonDecode(lCatStr));
      } else {
        _lessonCategories = ['شروحات منهجية', 'تطبيقات عملية ومشاريع', 'خوارزميات وحل مشكلات', 'نصائح ومفاهيم برمجية'];
      }

      final updatesStr = prefs.getString('site_latest_updates');
      if (updatesStr != null) {
        _latestUpdates = List<Map<String, dynamic>>.from(jsonDecode(updatesStr));
      }

      final iQuizzesStr = prefs.getString('site_interactive_quizzes');
      if (iQuizzesStr != null) {
        _interactiveQuizzes = List<Map<String, dynamic>>.from(jsonDecode(iQuizzesStr));
      }

      final qSubStr = prefs.getString('site_quiz_submissions');
      if (qSubStr != null) {
        _quizSubmissions = List<Map<String, dynamic>>.from(jsonDecode(qSubStr));
      }

      final wChallStr = prefs.getString('site_weekly_challenges');
      if (wChallStr != null) {
        _weeklyChallenges = List<Map<String, dynamic>>.from(jsonDecode(wChallStr));
      }
      if (_weeklyChallenges.length < 50) {
        _weeklyChallenges = FiftyChallengesData.getAllChallenges();
      }

      final cSubStr = prefs.getString('site_challenge_submissions');
      if (cSubStr != null) {
        _challengeSubmissions = List<Map<String, dynamic>>.from(jsonDecode(cSubStr));
      }

      final membersStr = prefs.getString('site_members');
      if (membersStr != null) {
        _members = List<Map<String, dynamic>>.from(jsonDecode(membersStr));
      }

      final notifStr = prefs.getString('site_notifications');
      if (notifStr != null) {
        try {
          _notifications = List<Map<String, dynamic>>.from(jsonDecode(notifStr));
        } catch (_) {}
      }

      final recStr = prefs.getString('site_recording_lessons');
      if (recStr != null) {
        _recordingLessons.clear();
        _recordingLessons.addAll(List<Map<String, dynamic>>.from(jsonDecode(recStr)));
      }

      final artStr = prefs.getString('site_articles');
      if (artStr != null && artStr.isNotEmpty) {
        try {
          _articles = List<Map<String, dynamic>>.from(jsonDecode(artStr));
          _sortArticles();
        } catch (_) {}
      }

      final aCatStr = prefs.getString('site_article_categories');
      if (aCatStr != null) {
        _articleCategories = List<String>.from(jsonDecode(aCatStr));
      } else {
        _articleCategories = ['علوم الحاسب والبرمجة', 'الذكاء الاصطناعي', 'تطوير الويب', 'نصائح ومفاهيم برمجية'];
      }

      final currentUid = AuthService.instance.currentUser?.uid ?? 'guest';
      final readStr = prefs.getString('notifs_last_read_$currentUid');
      if (readStr != null && readStr.isNotEmpty) {
        try {
          _lastNotificationsReadAt = DateTime.parse(readStr);
        } catch (_) {}
      }

      // Load custom session codes from local storage
      for (int i = 1; i <= 49; i++) {
        final savedCode = prefs.getString('kids_session_code_$i');
        if (savedCode != null && savedCode.isNotEmpty) {
          _kidsSessionCustomCodes[i] = savedCode;
        }
      }

      _isInitialized = true;
      notifyListeners();

      // 2. Connect directly to Firebase Cloud Firestore for Live Sync
      _bindFirestoreListeners();
      AuthService.instance.addListener(_onAuthChangedForAdminData);
      _onAuthChangedForAdminData();
    } catch (e) {
      debugPrint("SiteDataService init warning: $e");
      _isInitialized = true;
      notifyListeners();
    }
  }

  void _bindFirestoreListeners() {
    if (!isFirebaseReady) return;
    try {
      // Courses Collection
      _firestore.collection('courses').snapshots().listen((snapshot) {
        if (snapshot.docs.isNotEmpty) {
          _courses = snapshot.docs.map((doc) {
            final data = doc.data();
            data['id'] = doc.id;
            final clist = (data['lessons'] as List?) ?? [];
            for (final l in clist) {
              if (l is Map<String, dynamic>) _normalizeLesson(l);
            }
            return data;
          }).toList();
          _saveCourses();
          notifyListeners();

          // Listen to subcollections (المرحلة الخامسة: استماع حي للدروس في المجموعات الفرعية)
          for (final doc in snapshot.docs) {
            final courseId = doc.id;
            _firestore
                .collection('courses')
                .doc(courseId)
                .collection('lessons')
                .snapshots()
                .listen((subSnap) {
              if (subSnap.docs.isNotEmpty) {
                final subLessons = subSnap.docs.map((sDoc) {
                  final sData = sDoc.data();
                  sData['id'] = sDoc.id;
                  sData['courseId'] = courseId;
                  _normalizeLesson(sData);
                  return sData;
                }).toList();
                final cIdx = _courses.indexWhere((c) => c['id'] == courseId);
                if (cIdx != -1) {
                  _courses[cIdx]['lessons'] = subLessons;
                  _saveCourses();
                  notifyListeners();
                }
              }
            }, onError: (_) {});
          }
        }
      }, onError: (e) => debugPrint("Firestore courses listener error: $e"));

      // Lessons Collection
      _firestore.collection('lessons').snapshots().listen((snapshot) {
        if (snapshot.docs.isNotEmpty) {
          _lessons = snapshot.docs.map((doc) {
            final data = doc.data();
            data['id'] = doc.id;
            _normalizeLesson(data);
            return data;
          }).toList();
          _saveLessons();
          notifyListeners();
        }
      }, onError: (e) => debugPrint("Firestore lessons listener error: $e"));

      // Interactive Quizzes Collection
      _firestore.collection('interactive_quizzes').snapshots().listen((snapshot) {
        if (snapshot.docs.isNotEmpty) {
          _interactiveQuizzes = snapshot.docs.map((doc) {
            final d = doc.data();
            d['id'] = doc.id;
            return d;
          }).toList();
          _saveInteractiveQuizzes();
          notifyListeners();
        }
      }, onError: (e) => debugPrint("Firestore quizzes error: $e"));

      // Notifications Collection (Real-time live sync)
      _firestore.collection('notifications').snapshots().listen((snapshot) {
        _notifications = snapshot.docs.map((doc) {
          final d = doc.data();
          d['id'] = doc.id;
          return d;
        }).toList();
        _notifications.sort((a, b) => (b['createdAt'] ?? '').toString().compareTo((a['createdAt'] ?? '').toString()));
        _saveNotifications();
        notifyListeners();
      }, onError: (e) => debugPrint("Firestore notifications error: $e"));

      // Latest Updates Collection
      _firestore.collection('latest_updates').snapshots().listen((snapshot) {
        if (snapshot.docs.isNotEmpty) {
          _latestUpdates = snapshot.docs.map((doc) {
            final d = doc.data();
            d['id'] = doc.id;
            return d;
          }).toList();
          _saveLatestUpdates();
          notifyListeners();
        }
      }, onError: (e) => debugPrint("Firestore updates error: $e"));

      // Recording Lessons Collection (جلسات التصوير والسبورة الذكية الحية)
      _firestore.collection('recording_lessons').snapshots().listen((snapshot) {
        if (snapshot.docs.isNotEmpty) {
          _recordingLessons.clear();
          _recordingLessons.addAll(snapshot.docs.map((doc) {
            final d = doc.data();
            d['id'] = doc.id;
            return d;
          }).toList());
          _saveRecordingLessons();
          notifyListeners();
        }
      }, onError: (e) => debugPrint("Firestore recording_lessons error: $e"));

      // Articles Collection (المقالات)
      _firestore.collection('articles').snapshots().listen((snapshot) {
        _articles = snapshot.docs.map((doc) {
          final d = doc.data();
          d['id'] = doc.id;
          return d;
        }).toList();
        _sortArticles();
        _saveArticles();
        notifyListeners();
      }, onError: (e) {
        debugPrint("Firestore articles error: $e");
      });

      // Article Categories Collection (تصنيفات المقالات)
      _firestore.collection('article_categories').snapshots().listen((snapshot) {
        if (snapshot.docs.isNotEmpty) {
          _articleCategories = snapshot.docs.map((doc) => (doc.data()['name'] ?? doc.id).toString()).toList();
          _saveArticleCategories();
          notifyListeners();
        }
      }, onError: (e) => debugPrint("Firestore article_categories error: $e"));

      // Kids Sessions Custom Code Collection (جلسات تصوير كورس الاطفال المخصصة)
      _firestore.collection('kids_sessions_code').snapshots().listen((snapshot) {
        for (var doc in snapshot.docs) {
          final d = doc.data();
          final num = d['lectureNumber'] as int?;
          final code = d['htmlCode'] as String?;
          if (num != null && code != null) {
            _kidsSessionCustomCodes[num] = code;
          }
        }
        notifyListeners();
      }, onError: (e) => debugPrint("Firestore kids_sessions_code error: $e"));

    } catch (e) {
      debugPrint("Error binding Firestore listeners: $e");
    }
  }

  void _onAuthChangedForAdminData() {
    if (!isFirebaseReady) return;
    final auth = AuthService.instance;
    final user = auth.currentUser;
    final isAdmin = user != null && (auth.isAdmin || AuthService.isSuperAdminEmail(user.email));

    if (isAdmin && !_adminListenersBound) {
      _adminListenersBound = true;
      _quizSubStream = _firestore.collection('quiz_submissions').orderBy('date', descending: true).snapshots().listen((snapshot) {
        _quizSubmissions = snapshot.docs.map((doc) {
          final d = doc.data();
          d['id'] = doc.id;
          return d;
        }).toList();
        _saveQuizSubmissions();
        notifyListeners();
      }, onError: (e) => debugPrint("Firestore quiz_submissions error: $e"));

      _challSubStream = _firestore.collection('challenge_submissions').snapshots().listen((snapshot) {
        _challengeSubmissions = snapshot.docs.map((doc) {
          final d = doc.data();
          d['id'] = doc.id;
          return d;
        }).toList();
        _saveChallengeSubmissions();
        notifyListeners();
      }, onError: (e) => debugPrint("Firestore challenge_submissions error: $e"));

      _membersStream = _firestore.collection('users').snapshots().listen((snapshot) {
        _members = snapshot.docs.map((doc) {
          final d = doc.data();
          d['id'] = doc.id;
          d['uid'] = doc.id;
          return d;
        }).toList();
        _saveMembers();
        notifyListeners();
      }, onError: (e) => debugPrint("Firestore users error: $e"));
    } else if (!isAdmin && _adminListenersBound) {
      _adminListenersBound = false;
      _quizSubStream?.cancel();
      _challSubStream?.cancel();
      _membersStream?.cancel();
      _quizSubStream = null;
      _challSubStream = null;
      _membersStream = null;
      _members = [];
      _quizSubmissions = [];
      _challengeSubmissions = [];
      notifyListeners();
    } else if (!isAdmin) {
      // Ensure private member cache isn't exposed to unauthenticated/non-admin users
      if (_members.isNotEmpty) {
        _members = [];
        notifyListeners();
      }
    }
  }

  // Save Kids Session Custom Code (حفظ كود الجلسة في فايرستور ومحلياً)
  Future<void> saveKidsSessionCustomCode(int lectureNumber, String htmlCode) async {
    _kidsSessionCustomCodes[lectureNumber] = htmlCode;
    notifyListeners();

    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString('kids_session_code_$lectureNumber', htmlCode);
    } catch (_) {}

    if (isFirebaseReady) {
      try {
        await _firestore.collection('kids_sessions_code').doc('lecture_$lectureNumber').set({
          'lectureNumber': lectureNumber,
          'htmlCode': htmlCode,
          'updatedAt': FieldValue.serverTimestamp(),
        });
      } catch (e) {
        debugPrint("Error saving session code to Firestore: $e");
      }
    }
  }

  // Delete Kids Session Custom Code (استعادة الكود الأصلي للجلسة)
  Future<void> deleteKidsSessionCustomCode(int lectureNumber) async {
    _kidsSessionCustomCodes.remove(lectureNumber);
    notifyListeners();

    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.remove('kids_session_code_$lectureNumber');
    } catch (_) {}

    if (isFirebaseReady) {
      try {
        await _firestore.collection('kids_sessions_code').doc('lecture_$lectureNumber').delete();
      } catch (e) {
        debugPrint("Error deleting session code from Firestore: $e");
      }
    }
  }

  void _normalizeLesson(Map<String, dynamic> lesson) {
    if (lesson['imageUrl'] != null && (lesson['image'] == null || lesson['image'].toString().isEmpty)) {
      lesson['image'] = lesson['imageUrl'];
    }
    if (lesson['image'] != null && (lesson['imageUrl'] == null || lesson['imageUrl'].toString().isEmpty)) {
      lesson['imageUrl'] = lesson['image'];
    }
    if (lesson['videoUrl'] != null && (lesson['youtubeUrl'] == null || lesson['youtubeUrl'].toString().isEmpty)) {
      lesson['youtubeUrl'] = lesson['videoUrl'];
    }
    if (lesson['youtubeUrl'] != null && (lesson['videoUrl'] == null || lesson['videoUrl'].toString().isEmpty)) {
      lesson['videoUrl'] = lesson['youtubeUrl'];
    }
    if (lesson['category'] != null && (lesson['subject'] == null || lesson['subject'].toString().isEmpty)) {
      lesson['subject'] = lesson['category'];
    }
    if (lesson['subject'] != null && (lesson['category'] == null || lesson['category'].toString().isEmpty)) {
      lesson['category'] = lesson['subject'];
    }
    if (lesson['bookUrl'] != null && (lesson['bookLink'] == null || lesson['bookLink'].toString().isEmpty)) {
      lesson['bookLink'] = lesson['bookUrl'];
    }
    if (lesson['bookLink'] != null && (lesson['bookUrl'] == null || lesson['bookUrl'].toString().isEmpty)) {
      lesson['bookUrl'] = lesson['bookLink'];
    }

    // Bidirectional HTML content normalization
    final htmlCode = (lesson['htmlCode'] ?? '').toString().trim();
    final content = (lesson['content'] ?? '').toString().trim();
    if (htmlCode.isNotEmpty && content.isEmpty) {
      lesson['content'] = htmlCode;
    } else if (content.isNotEmpty && htmlCode.isEmpty) {
      lesson['htmlCode'] = content;
    }

    // Detect if content is HTML
    final activeText = htmlCode.isNotEmpty ? htmlCode : content;
    if (activeText.contains('<style') ||
        activeText.contains('<div') ||
        activeText.contains('<iframe') ||
        activeText.contains('<p') ||
        activeText.startsWith('<')) {
      lesson['editorType'] = 'html';
    }
  }

  // =========================================================================
  // COURSES CRUD (Synced with Firestore 'courses')
  // =========================================================================
  Future<void> createCourse(Map<String, dynamic> course) => addCourse(course);
  Future<void> addCourse(Map<String, dynamic> course) async {
    final id = course['id']?.toString() ?? 'course_${DateTime.now().millisecondsSinceEpoch}';
    course['id'] = id;
    course['isPaid'] = course['isPaid'] == true;
    _courses.add(course);
    await _saveCourses();
    notifyListeners();

    if (isFirebaseReady) {
      try {
        await _firestore.collection('courses').doc(id).set(course, SetOptions(merge: true));
      } catch (e) {
        debugPrint("Firestore addCourse error: $e");
      }
    }
  }

  Future<void> updateCourse(String id, Map<String, dynamic> updated) async {
    final idx = _courses.indexWhere((c) => c['id'] == id);
    if (idx != -1) {
      updated['id'] = id;
      updated['isPaid'] = updated['isPaid'] == true;
      _courses[idx] = updated;
      await _saveCourses();
      notifyListeners();

      if (isFirebaseReady) {
        try {
          await _firestore.collection('courses').doc(id).set(updated, SetOptions(merge: true));
        } catch (e) {
          debugPrint("Firestore updateCourse error: $e");
        }
      }
    }
  }

  Future<void> deleteCourse(String id) async {
    _courses.removeWhere((c) => c['id'] == id);
    await _saveCourses();
    notifyListeners();

    if (isFirebaseReady) {
      try {
        await _firestore.collection('courses').doc(id).delete();
      } catch (e) {
        debugPrint("Firestore deleteCourse error: $e");
      }
    }
  }

  Future<void> addLessonToCourse(String courseId, Map<String, dynamic> lesson) async {
    var idx = _courses.indexWhere((c) => c['id'] == courseId);
    if (idx == -1) {
      final newCourse = {
        'id': courseId,
        'title': lesson['courseTitle'] ?? courseId,
        'lessons': <Map<String, dynamic>>[],
        'isPublished': true,
        'isPaid': false,
        'createdAt': DateTime.now().toIso8601String(),
      };
      _courses.add(newCourse);
      idx = _courses.length - 1;
    }

    final lessonId = (lesson['id'] != null && lesson['id'].toString().isNotEmpty)
        ? lesson['id'].toString()
        : 'lec_${DateTime.now().millisecondsSinceEpoch}';
    lesson['id'] = lessonId;
    lesson['courseId'] = courseId;
    _normalizeLesson(lesson);
    final list = List<Map<String, dynamic>>.from(_courses[idx]['lessons'] ?? []);
    list.add(lesson);
    _courses[idx]['lessons'] = list;
    await _saveCourses();
    notifyListeners();

    if (isFirebaseReady) {
      try {
        await _firestore
            .collection('courses')
            .doc(courseId)
            .collection('lessons')
            .doc(lessonId)
            .set(lesson, SetOptions(merge: true));

        await _firestore.collection('courses').doc(courseId).set({
          'id': courseId,
          'lessons': list,
          'updatedAt': DateTime.now().toIso8601String(),
        }, SetOptions(merge: true));
      } catch (e) {
        debugPrint("Firestore addLessonToCourse error: $e");
      }
    }
  }

  Future<void> updateLessonInCourse(String courseId, String lessonId, Map<String, dynamic> updatedLesson) async {
    final idx = _courses.indexWhere((c) => c['id'] == courseId);
    if (idx != -1) {
      final list = List<Map<String, dynamic>>.from(_courses[idx]['lessons'] ?? []);
      final lIdx = list.indexWhere((l) => l['id'] == lessonId);
      if (lIdx != -1) {
        updatedLesson['id'] = lessonId;
        updatedLesson['courseId'] = courseId;
        _normalizeLesson(updatedLesson);
        list[lIdx] = updatedLesson;
        _courses[idx]['lessons'] = list;
        await _saveCourses();
        notifyListeners();

        if (isFirebaseReady) {
          try {
            // Update subcollection doc
            await _firestore
                .collection('courses')
                .doc(courseId)
                .collection('lessons')
                .doc(lessonId)
                .set(updatedLesson, SetOptions(merge: true));

            await _firestore.collection('courses').doc(courseId).update({'lessons': list});
          } catch (e) {
            debugPrint("Firestore updateLessonInCourse error: $e");
          }
        }
      }
    }
  }

  Future<void> deleteLessonFromCourse(String courseId, String lessonId) async {
    final idx = _courses.indexWhere((c) => c['id'] == courseId);
    if (idx != -1) {
      final list = List<Map<String, dynamic>>.from(_courses[idx]['lessons'] ?? []);
      list.removeWhere((l) => l['id'] == lessonId);
      _courses[idx]['lessons'] = list;
      await _saveCourses();
      notifyListeners();

      if (isFirebaseReady) {
        try {
          // Delete from subcollection
          await _firestore
              .collection('courses')
              .doc(courseId)
              .collection('lessons')
              .doc(lessonId)
              .delete();

          await _firestore.collection('courses').doc(courseId).update({'lessons': list});
        } catch (e) {
          debugPrint("Firestore deleteLessonFromCourse error: $e");
        }
      }
    }
  }

  /// Safe, non-destructive migration utility: Migrates all course lessons to subcollections
  Future<int> migrateLessonsToSubcollections() async {
    int count = 0;
    if (!isFirebaseReady) return 0;
    try {
      final coursesSnap = await _firestore.collection('courses').get();
      for (final courseDoc in coursesSnap.docs) {
        final courseData = courseDoc.data();
        final courseId = courseDoc.id;
        final lessons = (courseData['lessons'] as List?) ?? [];

        for (final rawItem in lessons) {
          if (rawItem is Map) {
            final item = Map<String, dynamic>.from(rawItem);
            final lessonId = item['id']?.toString() ?? 'lec_${DateTime.now().millisecondsSinceEpoch}_$count';
            item['id'] = lessonId;
            item['courseId'] = courseId;
            _normalizeLesson(item);

            await _firestore
                .collection('courses')
                .doc(courseId)
                .collection('lessons')
                .doc(lessonId)
                .set(item, SetOptions(merge: true));
            count++;
          }
        }
      }
      debugPrint("Migration completed: $count lessons copied to subcollections.");
    } catch (e) {
      debugPrint("Error migrating lessons to subcollections: $e");
    }
    return count;
  }

  Future<void> _saveCourses() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('site_courses', jsonEncode(_courses));
  }

  // =========================================================================
  // COURSE CATEGORIES CRUD (Synced with Firestore 'course_categories')
  // =========================================================================
  Future<void> addCourseCategory(String category) async {
    final cat = category.trim();
    if (cat.isNotEmpty && !_courseCategories.contains(cat)) {
      _courseCategories.add(cat);
      await _saveCourseCategories();
      notifyListeners();

      if (isFirebaseReady) {
        try {
          final id = 'ccat_${cat.hashCode.abs()}';
          await _firestore.collection('course_categories').doc(id).set({'name': cat, 'createdAt': FieldValue.serverTimestamp()});
        } catch (e) {
          debugPrint("Firestore addCourseCategory error: $e");
        }
      }
    }
  }

  Future<void> updateCourseCategory(String oldCat, String newCat) async {
    final idx = _courseCategories.indexOf(oldCat);
    if (idx != -1 && newCat.trim().isNotEmpty) {
      _courseCategories[idx] = newCat.trim();
      for (final c in _courses) {
        if (c['category'] == oldCat) {
          c['category'] = newCat.trim();
        }
      }
      await _saveCourses();
      await _saveCourseCategories();
      notifyListeners();

      if (isFirebaseReady) {
        try {
          final oldId = 'ccat_${oldCat.hashCode.abs()}';
          final newId = 'ccat_${newCat.trim().hashCode.abs()}';
          await _firestore.collection('course_categories').doc(oldId).delete();
          await _firestore.collection('course_categories').doc(newId).set({'name': newCat.trim()});
        } catch (e) {
          debugPrint("Firestore updateCourseCategory error: $e");
        }
      }
    }
  }

  Future<void> deleteCourseCategory(String category) async {
    _courseCategories.remove(category);
    await _saveCourseCategories();
    notifyListeners();

    if (isFirebaseReady) {
      try {
        final id = 'ccat_${category.hashCode.abs()}';
        await _firestore.collection('course_categories').doc(id).delete();
      } catch (e) {
        debugPrint("Firestore deleteCourseCategory error: $e");
      }
    }
  }

  Future<void> _saveCourseCategories() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('site_course_categories', jsonEncode(_courseCategories));
  }

  // =========================================================================
  // LESSON CATEGORIES CRUD (Synced with Firestore 'lesson_categories')
  // =========================================================================
  Future<void> addLessonCategory(String category) async {
    final cat = category.trim();
    if (cat.isNotEmpty && !_lessonCategories.contains(cat)) {
      _lessonCategories.add(cat);
      await _saveLessonCategories();
      notifyListeners();

      if (isFirebaseReady) {
        try {
          final id = 'lcat_${cat.hashCode.abs()}';
          await _firestore.collection('lesson_categories').doc(id).set({'name': cat, 'createdAt': FieldValue.serverTimestamp()});
        } catch (e) {
          debugPrint("Firestore addLessonCategory error: $e");
        }
      }
    }
  }

  Future<void> updateLessonCategory(String oldCat, String newCat) async {
    final idx = _lessonCategories.indexOf(oldCat);
    if (idx != -1 && newCat.trim().isNotEmpty) {
      _lessonCategories[idx] = newCat.trim();
      for (final l in _lessons) {
        if (l['category'] == oldCat || l['subject'] == oldCat) {
          l['category'] = newCat.trim();
          l['subject'] = newCat.trim();
        }
      }
      await _saveLessons();
      await _saveLessonCategories();
      notifyListeners();

      if (isFirebaseReady) {
        try {
          final oldId = 'lcat_${oldCat.hashCode.abs()}';
          final newId = 'lcat_${newCat.trim().hashCode.abs()}';
          await _firestore.collection('lesson_categories').doc(oldId).delete();
          await _firestore.collection('lesson_categories').doc(newId).set({'name': newCat.trim()});
        } catch (e) {
          debugPrint("Firestore updateLessonCategory error: $e");
        }
      }
    }
  }

  Future<void> deleteLessonCategory(String category) async {
    _lessonCategories.remove(category);
    await _saveLessonCategories();
    notifyListeners();

    if (isFirebaseReady) {
      try {
        final id = 'lcat_${category.hashCode.abs()}';
        await _firestore.collection('lesson_categories').doc(id).delete();
      } catch (e) {
        debugPrint("Firestore deleteLessonCategory error: $e");
      }
    }
  }

  Future<void> _saveLessonCategories() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('site_lesson_categories', jsonEncode(_lessonCategories));
  }

  // =========================================================================
  // LESSONS CRUD (Synced with Firestore 'lessons')
  // =========================================================================
  Future<void> addLesson(Map<String, dynamic> lesson) async {
    final id = lesson['id']?.toString() ?? 'lesson_${DateTime.now().millisecondsSinceEpoch}';
    lesson['id'] = id;
    lesson['isPaid'] = lesson['isPaid'] == true;
    _normalizeLesson(lesson);
    _lessons.add(lesson);
    await _saveLessons();
    notifyListeners();

    if (isFirebaseReady) {
      try {
        await _firestore.collection('lessons').doc(id).set(lesson, SetOptions(merge: true));
      } catch (e) {
        debugPrint("Firestore addLesson error: $e");
      }
    }
  }

  Future<void> updateLesson(String id, Map<String, dynamic> updated) async {
    final idx = _lessons.indexWhere((l) => l['id'] == id);
    if (idx != -1) {
      updated['id'] = id;
      updated['isPaid'] = updated['isPaid'] == true;
      _normalizeLesson(updated);
      _lessons[idx] = updated;
      await _saveLessons();
      notifyListeners();

      if (isFirebaseReady) {
        try {
          await _firestore.collection('lessons').doc(id).set(updated, SetOptions(merge: true));
        } catch (e) {
          debugPrint("Firestore updateLesson error: $e");
        }
      }
    }
  }

  Future<void> deleteLesson(String id) async {
    _lessons.removeWhere((l) => l['id'] == id);
    await _saveLessons();
    notifyListeners();

    if (isFirebaseReady) {
      try {
        await _firestore.collection('lessons').doc(id).delete();
      } catch (e) {
        debugPrint("Firestore deleteLesson error: $e");
      }
    }
  }

  Future<void> _saveLessons() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('site_lessons', jsonEncode(_lessons));
  }

  // =========================================================================
  // LESSON PLAYLISTS CRUD (Curricula / مناهج)
  // =========================================================================
  Future<void> createLessonPlaylist(Map<String, dynamic> playlist) => addLessonPlaylist(playlist);
  Future<void> addLessonPlaylist(Map<String, dynamic> playlist) async {
    final id = playlist['id']?.toString() ?? 'pl_${DateTime.now().millisecondsSinceEpoch}';
    playlist['id'] = id;
    _lessonPlaylists.add(playlist);
    await _saveLessonPlaylists();
    notifyListeners();

    if (isFirebaseReady) {
      try {
        await _firestore.collection('lesson_playlists').doc(id).set(playlist, SetOptions(merge: true));
      } catch (e) {
        debugPrint("Firestore addLessonPlaylist error: $e");
      }
    }
  }

  Future<void> updateLessonPlaylist(String id, Map<String, dynamic> updated) async {
    final idx = _lessonPlaylists.indexWhere((p) => p['id'] == id);
    if (idx != -1) {
      updated['id'] = id;
      _lessonPlaylists[idx] = updated;
      await _saveLessonPlaylists();
      notifyListeners();

      if (isFirebaseReady) {
        try {
          await _firestore.collection('lesson_playlists').doc(id).set(updated, SetOptions(merge: true));
        } catch (e) {
          debugPrint("Firestore updateLessonPlaylist error: $e");
        }
      }
    }
  }

  Future<void> deleteLessonPlaylist(String id) async {
    _lessonPlaylists.removeWhere((p) => p['id'] == id);
    await _saveLessonPlaylists();
    notifyListeners();

    if (isFirebaseReady) {
      try {
        await _firestore.collection('lesson_playlists').doc(id).delete();
      } catch (e) {
        debugPrint("Firestore deleteLessonPlaylist error: $e");
      }
    }
  }

  Future<void> clearAllLessonPlaylists() async {
    _lessonPlaylists.clear();
    await _saveLessonPlaylists();
    notifyListeners();

    if (isFirebaseReady) {
      try {
        final snap = await _firestore.collection('lesson_playlists').get();
        for (final doc in snap.docs) {
          await doc.reference.delete();
        }
      } catch (e) {
        debugPrint("Firestore clearAllLessonPlaylists error: $e");
      }
    }
  }

  Future<void> _saveLessonPlaylists() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('site_lesson_playlists', jsonEncode(_lessonPlaylists));
  }

  // =========================================================================
  // ARTICLES CRUD (المقالات)
  // =========================================================================
  void _sortArticles() {
    _articles.sort((a, b) {
      final orderA = (a['displayOrder'] is num)
          ? (a['displayOrder'] as num).toInt()
          : ((a['order'] is num) ? (a['order'] as num).toInt() : 50);
      final orderB = (b['displayOrder'] is num)
          ? (b['displayOrder'] as num).toInt()
          : ((b['order'] is num) ? (b['order'] as num).toInt() : 50);
      if (orderA != orderB) {
        return orderA.compareTo(orderB);
      }
      final dateA = (a['createdAt'] ?? '').toString();
      final dateB = (b['createdAt'] ?? '').toString();
      return dateB.compareTo(dateA);
    });
  }

  String _cleanArticleImageUrl(String rawUrl, String title, String id) {
    var u = rawUrl.trim();

    // Map title/id to article index (1 to 17)
    int getArticleNumber() {
      if (title.contains('انطلاقة') || title.contains('أول لغة')) return 1;
      if (title.contains('بايثون') && !title.contains('متغيرات')) return 2;
      if (title.contains('سكراتش') || title.contains('البلوكات') || title.contains('الليجو')) return 3;
      if (title.contains('فرسان') || title.contains('HTML') || title.contains('بناء أول موقع')) return 4;
      if (title.contains('لغة الآلة') || title.contains('0 و 1')) return 5;
      if (title.contains('الخوارزميات') || title.contains('كيف تفكر')) return 6;
      if (title.contains('الشبكات العصبية')) return 7;
      if (title.contains('الأمن السيبراني')) return 8;
      if (title.contains('المدن الذكية')) return 9;
      if (title.contains('حصاد 2027')) return 10;
      if (title.contains('تطورت لغات البرمجة')) return 11;
      if (title.contains('تشريح صندوق الكمبيوتر')) return 12;
      if (title.contains('متغيرات بايثون')) return 13;
      if (title.contains('التشفير')) return 14;
      if (title.contains('كلمة مرور')) return 15;
      if (title.contains('صيد الحسابات') || title.contains('Phishing')) return 16;
      if (title.contains('جدران الحماية') || title.contains('Firewalls')) return 17;
      final numMatch = RegExp(r'\b0*(\d{1,3})\b').firstMatch(title.trim().isNotEmpty ? title.trim() : id);
      return numMatch != null ? (int.tryParse(numMatch.group(1)!) ?? 1) : 1;
    }

    if (u == 'صوره' || u.isEmpty || u.contains('placeholder')) {
      final n = getArticleNumber();
      return '/images/articles/${n.toString().padLeft(2, '0')}/1.png';
    }

    if (u.contains('صوره المقال') || u.contains('صوره%20المقال')) {
      final n = getArticleNumber();
      final imgNum = RegExp(r'(\d+)\.(?:png|jpg|jpeg|webp)').firstMatch(u)?.group(1) ?? '1';
      return '/images/articles/${n.toString().padLeft(2, '0')}/$imgNum.png';
    }

    if (u.startsWith('assets/images/articles/')) {
      u = u.replaceFirst('assets', '');
    } else if (u.startsWith('images/articles/')) {
      u = '/$u';
    }

    return u;
  }

  Future<void> addArticle(Map<String, dynamic> article) async {
    final id = (article['id'] != null && article['id'].toString().isNotEmpty)
        ? article['id'].toString()
        : 'art_${DateTime.now().millisecondsSinceEpoch}';
    article['id'] = id;
    article['createdAt'] ??= DateTime.now().toIso8601String();
    article['isPublished'] ??= true;
    article['displayOrder'] ??= 50;

    // Auto extract image thumbnail if missing or unformatted
    var img = (article['imageUrl'] ?? article['image'] ?? '').toString().trim();
    if (img.isEmpty || img == 'صوره' || img.contains('صوره المقال') || img.contains('placeholder')) {
      final code = (article['htmlCode'] ?? article['content'] ?? '').toString();
      final imgMatch = RegExp(r'''<img\b[^>]*?\bsrc\s*=\s*["']([^"']+)["']''', caseSensitive: false).firstMatch(code);
      if (imgMatch != null && imgMatch.group(1) != null) {
        img = imgMatch.group(1)!;
      }
    }
    final resolvedImg = _cleanArticleImageUrl(img, (article['title'] ?? '').toString(), id);
    article['imageUrl'] = resolvedImg;
    article['image'] = resolvedImg;

    _articles.insert(0, article);
    _sortArticles();
    await _saveArticles();
    notifyListeners();

    if (isFirebaseReady) {
      try {
        await _firestore.collection('articles').doc(id).set(article, SetOptions(merge: true));
      } catch (e) {
        debugPrint("Firestore addArticle error: $e");
      }
    }
  }

  Future<void> updateArticle(String id, Map<String, dynamic> updated) async {
    final idx = _articles.indexWhere((a) => a['id'] == id);
    if (idx != -1) {
      updated['id'] = id;
      updated['updatedAt'] = DateTime.now().toIso8601String();
      updated['displayOrder'] ??= _articles[idx]['displayOrder'] ?? 50;

      // Auto extract image thumbnail if missing or unformatted
      var img = (updated['imageUrl'] ?? updated['image'] ?? '').toString().trim();
      if (img.isEmpty || img == 'صوره' || img.contains('صوره المقال') || img.contains('placeholder')) {
        final code = (updated['htmlCode'] ?? updated['content'] ?? '').toString();
        final imgMatch = RegExp(r'''<img\b[^>]*?\bsrc\s*=\s*["']([^"']+)["']''', caseSensitive: false).firstMatch(code);
        if (imgMatch != null && imgMatch.group(1) != null) {
          img = imgMatch.group(1)!;
        }
      }
      final resolvedImg = _cleanArticleImageUrl(img, (updated['title'] ?? '').toString(), id);
      updated['imageUrl'] = resolvedImg;
      updated['image'] = resolvedImg;

      _articles[idx] = updated;
      _sortArticles();
      await _saveArticles();
      notifyListeners();

      if (isFirebaseReady) {
        try {
          await _firestore.collection('articles').doc(id).set(updated, SetOptions(merge: true));
        } catch (e) {
          debugPrint("Firestore updateArticle error: $e");
        }
      }
    }
  }

  Future<void> updateArticleOrder(String id, int newOrder) async {
    final idx = _articles.indexWhere((a) => a['id'] == id);
    if (idx != -1) {
      _articles[idx]['displayOrder'] = newOrder;
      _sortArticles();
      await _saveArticles();
      notifyListeners();

      if (isFirebaseReady) {
        try {
          await _firestore.collection('articles').doc(id).set({
            'displayOrder': newOrder,
          }, SetOptions(merge: true));
        } catch (e) {
          debugPrint("Firestore updateArticleOrder error: $e");
        }
      }
    }
  }

  Future<void> deleteArticle(String id) async {
    _articles.removeWhere((a) => a['id'] == id);
    await _saveArticles();
    notifyListeners();

    if (isFirebaseReady) {
      try {
        await _firestore.collection('articles').doc(id).delete();
      } catch (e) {
        debugPrint("Firestore deleteArticle error: $e");
      }
    }
  }

  // =========================================================================
  // ARTICLE COMMENTS (التعليقات على المقالات للمسجلين فقط)
  // =========================================================================
  Future<void> addArticleComment({
    required String articleId,
    required String text,
    required String userName,
    required String userEmail,
    String? userPhoto,
    String? userId,
  }) async {
    final comment = {
      'id': 'cmt_${DateTime.now().millisecondsSinceEpoch}',
      'text': text.trim(),
      'userName': userName.trim().isNotEmpty ? userName.trim() : 'مستخدم المنصة',
      'userEmail': userEmail.trim(),
      'userPhoto': userPhoto ?? '',
      'userId': userId ?? '',
      'createdAt': DateTime.now().toIso8601String(),
    };

    final idx = _articles.indexWhere((a) => a['id'].toString() == articleId);
    if (idx != -1) {
      final article = Map<String, dynamic>.from(_articles[idx]);
      final comments = List<Map<String, dynamic>>.from(article['comments'] ?? []);
      comments.insert(0, comment);
      article['comments'] = comments;
      _articles[idx] = article;
      await _saveArticles();
      notifyListeners();

      if (isFirebaseReady) {
        try {
          await _firestore
              .collection('articles')
              .doc(articleId)
              .collection('comments')
              .doc(comment['id'])
              .set(comment);
          await _firestore.collection('articles').doc(articleId).set({
            'comments': comments,
          }, SetOptions(merge: true));
        } catch (e) {
          debugPrint("Firestore addArticleComment error: $e");
        }
      }
    }
  }

  Future<void> deleteArticleComment({
    required String articleId,
    required String commentId,
  }) async {
    final idx = _articles.indexWhere((a) => a['id'].toString() == articleId);
    if (idx != -1) {
      final article = Map<String, dynamic>.from(_articles[idx]);
      final comments = List<Map<String, dynamic>>.from(article['comments'] ?? []);
      comments.removeWhere((c) => c['id'].toString() == commentId);
      article['comments'] = comments;
      _articles[idx] = article;
      await _saveArticles();
      notifyListeners();

      if (isFirebaseReady) {
        try {
          await _firestore
              .collection('articles')
              .doc(articleId)
              .collection('comments')
              .doc(commentId)
              .delete();
          await _firestore.collection('articles').doc(articleId).set({
            'comments': comments,
          }, SetOptions(merge: true));
        } catch (e) {
          debugPrint("Firestore deleteArticleComment error: $e");
        }
      }
    }
  }

  Future<int> syncArticlesToFirestore() async {
    if (!isFirebaseReady) return 0;
    int syncedCount = 0;
    for (final a in _articles) {
      final id = a['id']?.toString() ?? '';
      if (id.isNotEmpty) {
        try {
          await _firestore.collection('articles').doc(id).set(a, SetOptions(merge: true));
          syncedCount++;
        } catch (e) {
          debugPrint("Error syncing article $id to Firestore: $e");
        }
      }
    }
    return syncedCount;
  }

  Future<void> _saveArticles() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('site_articles', jsonEncode(_articles));
  }

  // =========================================================================
  // ARTICLE CATEGORIES CRUD (تصنيفات المقالات)
  // =========================================================================
  Future<void> addArticleCategory(String category) async {
    final cat = category.trim();
    if (cat.isNotEmpty && !_articleCategories.contains(cat)) {
      _articleCategories.add(cat);
      await _saveArticleCategories();
      notifyListeners();

      if (isFirebaseReady) {
        try {
          final id = 'acat_${cat.hashCode.abs()}';
          await _firestore.collection('article_categories').doc(id).set({
            'name': cat,
            'createdAt': FieldValue.serverTimestamp(),
          });
        } catch (e) {
          debugPrint("Firestore addArticleCategory error: $e");
        }
      }
    }
  }

  Future<void> updateArticleCategory(String oldCat, String newCat) async {
    final idx = _articleCategories.indexOf(oldCat);
    if (idx != -1 && newCat.trim().isNotEmpty) {
      _articleCategories[idx] = newCat.trim();
      for (final a in _articles) {
        if (a['category'] == oldCat) {
          a['category'] = newCat.trim();
        }
      }
      await _saveArticles();
      await _saveArticleCategories();
      notifyListeners();

      if (isFirebaseReady) {
        try {
          final oldId = 'acat_${oldCat.hashCode.abs()}';
          final newId = 'acat_${newCat.trim().hashCode.abs()}';
          await _firestore.collection('article_categories').doc(oldId).delete();
          await _firestore.collection('article_categories').doc(newId).set({'name': newCat.trim()});
        } catch (e) {
          debugPrint("Firestore updateArticleCategory error: $e");
        }
      }
    }
  }

  Future<void> deleteArticleCategory(String category) async {
    _articleCategories.remove(category);
    await _saveArticleCategories();
    notifyListeners();

    if (isFirebaseReady) {
      try {
        final id = 'acat_${category.hashCode.abs()}';
        await _firestore.collection('article_categories').doc(id).delete();
      } catch (e) {
        debugPrint("Firestore deleteArticleCategory error: $e");
      }
    }
  }

  Future<void> _saveArticleCategories() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('site_article_categories', jsonEncode(_articleCategories));
  }

  // =========================================================================
  // INTERACTIVE QUIZZES CRUD (اختبر نفسك HTML)
  // =========================================================================
  Future<void> addInteractiveQuiz(Map<String, dynamic> quiz) async {
    final id = quiz['id']?.toString() ?? 'quiz_${DateTime.now().millisecondsSinceEpoch}';
    quiz['id'] = id;
    quiz['createdAt'] = DateTime.now().toIso8601String();
    _interactiveQuizzes.add(quiz);
    await _saveInteractiveQuizzes();
    notifyListeners();

    if (isFirebaseReady) {
      try {
        await _firestore.collection('interactive_quizzes').doc(id).set(quiz, SetOptions(merge: true));
      } catch (e) {
        debugPrint("Firestore addInteractiveQuiz error: $e");
      }
    }
  }

  Future<void> updateInteractiveQuiz(String id, Map<String, dynamic> updated) async {
    final idx = _interactiveQuizzes.indexWhere((q) => q['id'] == id);
    if (idx != -1) {
      updated['id'] = id;
      _interactiveQuizzes[idx] = updated;
      await _saveInteractiveQuizzes();
      notifyListeners();

      if (isFirebaseReady) {
        try {
          await _firestore.collection('interactive_quizzes').doc(id).set(updated, SetOptions(merge: true));
        } catch (e) {
          debugPrint("Firestore updateInteractiveQuiz error: $e");
        }
      }
    }
  }

  Future<void> deleteInteractiveQuiz(String id) async {
    _interactiveQuizzes.removeWhere((q) => q['id'] == id);
    await _saveInteractiveQuizzes();
    notifyListeners();

    if (isFirebaseReady) {
      try {
        await _firestore.collection('interactive_quizzes').doc(id).delete();
      } catch (e) {
        debugPrint("Firestore deleteInteractiveQuiz error: $e");
      }
    }
  }

  Future<void> _saveInteractiveQuizzes() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('site_interactive_quizzes', jsonEncode(_interactiveQuizzes));
  }

  // =========================================================================
  // QUIZ SUBMISSIONS (Student Results)
  // =========================================================================
  Future<void> addQuizSubmission(Map<String, dynamic> submission) async {
    final id = submission['id']?.toString() ?? 'sub_${DateTime.now().millisecondsSinceEpoch}';
    submission['id'] = id;
    submission['date'] = submission['date'] ?? "${DateTime.now().year}-${DateTime.now().month.toString().padLeft(2, '0')}-${DateTime.now().day.toString().padLeft(2, '0')}";
    _quizSubmissions.insert(0, submission);
    await _saveQuizSubmissions();
    notifyListeners();

    if (isFirebaseReady) {
      try {
        await _firestore.collection('quiz_submissions').doc(id).set(submission, SetOptions(merge: true));
      } catch (e) {
        debugPrint("Firestore addQuizSubmission error: $e");
      }
    }
  }

  Future<void> deleteQuizSubmission(String id) async {
    _quizSubmissions.removeWhere((s) => s['id'] == id);
    await _saveQuizSubmissions();
    notifyListeners();

    if (isFirebaseReady) {
      try {
        await _firestore.collection('quiz_submissions').doc(id).delete();
      } catch (e) {
        debugPrint("Firestore deleteQuizSubmission error: $e");
      }
    }
  }

  Future<void> _saveQuizSubmissions() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('site_quiz_submissions', jsonEncode(_quizSubmissions));
  }

  // =========================================================================
  // MEMBERS CRUD (Synced with Firestore 'users')
  // =========================================================================
  Future<void> addMember(Map<String, dynamic> member) async {
    final id = member['id']?.toString() ?? 'mem_${DateTime.now().millisecondsSinceEpoch}';
    member['id'] = id;
    member['uid'] = id;
    member['allowedCourses'] = member['allowedCourses'] ?? [];
    member['allowedLessons'] = member['allowedLessons'] ?? [];
    _members.add(member);
    await _saveMembers();
    notifyListeners();

    if (isFirebaseReady) {
      try {
        await _firestore.collection('users').doc(id).set(member, SetOptions(merge: true));
      } catch (e) {
        debugPrint("Firestore addMember error: $e");
      }
    }
  }

  Future<void> updateMember(String id, Map<String, dynamic> updated) async {
    final idx = _members.indexWhere((m) => m['id'] == id || m['uid'] == id);
    if (idx != -1) {
      updated['id'] = id;
      updated['uid'] = id;
      _members[idx] = updated;
      await _saveMembers();
      notifyListeners();

      if (isFirebaseReady) {
        try {
          await _firestore.collection('users').doc(id).set(updated, SetOptions(merge: true));
        } catch (e) {
          debugPrint("Firestore updateMember error: $e");
        }
      }
    }
  }

  Future<void> deleteMember(String id) async {
    _members.removeWhere((m) => m['id'] == id || m['uid'] == id);
    await _saveMembers();
    notifyListeners();

    if (isFirebaseReady) {
      try {
        await _firestore.collection('users').doc(id).delete();
      } catch (e) {
        debugPrint("Firestore deleteMember error: $e");
      }
    }
  }

  Future<void> _saveMembers() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('site_members', jsonEncode(_members));
  }

  Future<void> _saveNotifications() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('site_notifications', jsonEncode(_notifications));
  }

  Future<void> sendNotification({
    required String title,
    required String body,
    String target = 'all',
    String? targetUid,
    String? targetName,
    String? targetEmail,
    String? attachmentUrl,
    String? attachmentName,
    bool isHtml = false,
  }) async {
    final notif = {
      'id': 'notif_${DateTime.now().millisecondsSinceEpoch}',
      'title': title.trim(),
      'body': body.trim(),
      'target': target,
      'targetUid': targetUid,
      'targetName': targetName,
      'targetEmail': targetEmail,
      'attachmentUrl': attachmentUrl?.trim(),
      'attachmentName': attachmentName?.trim(),
      'isHtml': isHtml,
      'createdAt': DateTime.now().toIso8601String(),
      'sender': 'م. إسلام عاطف',
      'isRead': false,
    };
    _notifications.insert(0, notif);
    await _saveNotifications();
    notifyListeners();

    if (isFirebaseReady) {
      try {
        final notifId = notif['id'] as String;
        // 1. Save to Global Notifications
        await _firestore.collection('notifications').doc(notifId).set(notif, SetOptions(merge: true));

        // 2. If targetUid is specified, also save directly into user's notifications subcollection
        if (targetUid != null && targetUid.isNotEmpty && targetUid != 'all') {
          await _firestore
              .collection('users')
              .doc(targetUid)
              .collection('notifications')
              .doc(notifId)
              .set(notif, SetOptions(merge: true));
        }

        // 3. If targetEmail is given, find matching member and save to their doc as well
        if (targetEmail != null && targetEmail.isNotEmpty) {
          final matched = _members.where((m) => (m['email'] ?? '').toString().toLowerCase() == targetEmail.toLowerCase()).toList();
          for (final m in matched) {
            final mUid = (m['uid'] ?? m['id'] ?? '').toString();
            if (mUid.isNotEmpty && mUid != targetUid) {
              await _firestore
                  .collection('users')
                  .doc(mUid)
                  .collection('notifications')
                  .doc(notifId)
                  .set(notif, SetOptions(merge: true));
            }
          }
        }
      } catch (e) {
        debugPrint("Firestore sendNotification error: $e");
      }
    }
  }

  DateTime? _lastNotificationsReadAt;
  DateTime? get lastNotificationsReadAt => _lastNotificationsReadAt;

  List<Map<String, dynamic>> getNotificationsForUser(User? user) {
    return _notifications.where((n) {
      final target = (n['target'] ?? 'all').toString().trim().toLowerCase();
      if (target == 'all' || target.isEmpty) return true;
      if (user != null) {
        final uid = user.uid.trim();
        final email = (user.email ?? '').trim().toLowerCase();
        final tUid = (n['targetUid'] ?? '').toString().trim();
        final tEmail = (n['targetEmail'] ?? '').toString().trim().toLowerCase();
        if (target == uid || tUid == uid) return true;
        if (email.isNotEmpty && (target == email || tEmail == email)) return true;
      }
      return false;
    }).toList();
  }

  bool hasUnreadNotificationsFor(User? user) {
    final userNotifs = getNotificationsForUser(user);
    if (userNotifs.isEmpty) return false;
    if (_lastNotificationsReadAt == null) return true;
    for (final n in userNotifs) {
      final timeStr = (n['createdAt'] ?? '').toString();
      if (timeStr.isNotEmpty) {
        try {
          final dt = DateTime.parse(timeStr);
          if (dt.isAfter(_lastNotificationsReadAt!)) return true;
        } catch (_) {}
      }
    }
    return false;
  }

  Future<void> markNotificationsAsRead(User? user) async {
    _lastNotificationsReadAt = DateTime.now();
    notifyListeners();
    try {
      final prefs = await SharedPreferences.getInstance();
      final key = 'notifs_last_read_${user?.uid ?? 'guest'}';
      await prefs.setString(key, _lastNotificationsReadAt!.toIso8601String());
    } catch (_) {}
  }

  Future<void> deleteNotification(String id) async {
    final targetNotif = _notifications.firstWhere((n) => n['id'] == id, orElse: () => {});
    final targetUid = (targetNotif['targetUid'] ?? '').toString();

    _notifications.removeWhere((n) => n['id'] == id);
    await _saveNotifications();
    notifyListeners();

    if (isFirebaseReady) {
      try {
        await _firestore.collection('notifications').doc(id).delete();
        if (targetUid.isNotEmpty) {
          await _firestore
              .collection('users')
              .doc(targetUid)
              .collection('notifications')
              .doc(id)
              .delete();
        }
      } catch (e) {
        debugPrint("Firestore deleteNotification error: $e");
      }
    }
  }

  // =========================================================================
  // LATEST UPDATES (For Live Text Ticker)
  // =========================================================================
  Future<void> addLatestUpdate(Map<String, dynamic> update) async {
    final id = update['id']?.toString() ?? 'up_${DateTime.now().millisecondsSinceEpoch}';
    update['id'] = id;
    _latestUpdates.add(update);
    await _saveLatestUpdates();
    notifyListeners();

    if (isFirebaseReady) {
      try {
        await _firestore.collection('latest_updates').doc(id).set(update, SetOptions(merge: true));
      } catch (e) {
        debugPrint("Firestore addLatestUpdate error: $e");
      }
    }
  }

  Future<void> updateLatestUpdate(String id, Map<String, dynamic> updated) async {
    final idx = _latestUpdates.indexWhere((u) => u['id'] == id);
    if (idx != -1) {
      updated['id'] = id;
      _latestUpdates[idx] = updated;
      await _saveLatestUpdates();
      notifyListeners();

      if (isFirebaseReady) {
        try {
          await _firestore.collection('latest_updates').doc(id).set(updated, SetOptions(merge: true));
        } catch (e) {
          debugPrint("Firestore updateLatestUpdate error: $e");
        }
      }
    }
  }

  Future<void> deleteLatestUpdate(String id) async {
    _latestUpdates.removeWhere((u) => u['id'] == id);
    await _saveLatestUpdates();
    notifyListeners();

    if (isFirebaseReady) {
      try {
        await _firestore.collection('latest_updates').doc(id).delete();
      } catch (e) {
        debugPrint("Firestore deleteLatestUpdate error: $e");
      }
    }
  }

  Future<void> _saveLatestUpdates() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('site_latest_updates', jsonEncode(_latestUpdates));
  }

  // =========================================================================
  // WEEKLY CHALLENGES
  // =========================================================================
  Future<void> addWeeklyChallenge(Map<String, dynamic> challenge) async {
    final id = challenge['id']?.toString() ?? 'chall_${DateTime.now().millisecondsSinceEpoch}';
    challenge['id'] = id;
    _weeklyChallenges.add(challenge);
    await _saveWeeklyChallenges();
    notifyListeners();
  }

  Future<void> updateWeeklyChallenge(String id, Map<String, dynamic> updated) async {
    final idx = _weeklyChallenges.indexWhere((c) => c['id'] == id);
    if (idx != -1) {
      updated['id'] = id;
      _weeklyChallenges[idx] = updated;
      await _saveWeeklyChallenges();
      notifyListeners();
    }
  }

  Future<void> deleteWeeklyChallenge(String id) async {
    _weeklyChallenges.removeWhere((c) => c['id'] == id);
    await _saveWeeklyChallenges();
    notifyListeners();
  }

  Future<void> _saveWeeklyChallenges() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('site_weekly_challenges', jsonEncode(_weeklyChallenges));
  }

  bool isFridayTransitionDay() {
    return DateTime.now().weekday == DateTime.friday;
  }

  Map<String, dynamic>? getActiveChallenge() {
    final list = _weeklyChallenges.isNotEmpty
        ? _weeklyChallenges
        : FiftyChallengesData.getAllChallenges();

    if (list.isEmpty) return _weeklyChallenge;

    // 1. التحقق إن كان هناك تحدٍ يدوي تم تحديده صراحة من لوحة الإدارة
    if (_weeklyChallenge != null && (_weeklyChallenge!['isManualOverride'] == true || _weeklyChallenge!['status'] == 'نشط_يدوي')) {
      return _weeklyChallenge;
    }

    // 2. التغيير الأوتوماتيكي للتحديات بناءً على أسابيع السنة (السبت بداية كل أسبوع)
    final now = DateTime.now();
    final anchor = DateTime(2026, 10, 3); // السبت 3 أكتوبر 2026 بداية الأسبوع الأول
    int currentWeekNum = 1;
    if (now.isAfter(anchor)) {
      final daysDiff = now.difference(anchor).inDays;
      final weeksDiff = daysDiff ~/ 7;
      currentWeekNum = (weeksDiff % 50) + 1;
    } else {
      final dayOfYear = now.difference(DateTime(now.year, 1, 1)).inDays + 1;
      currentWeekNum = ((dayOfYear / 7).ceil() % 50).clamp(1, 50);
    }

    final match = list.firstWhere(
      (c) => c['weekNumber'] == currentWeekNum,
      orElse: () => list.firstWhere(
        (c) => c['week'] == currentWeekNum || c['id'] == 'chall_w${currentWeekNum.toString().padLeft(2, '0')}',
        orElse: () => list.first,
      ),
    );

    return Map<String, dynamic>.from(match);
  }

  Future<void> addChallengeSubmission(Map<String, dynamic> submission) async {
    final id = submission['id']?.toString() ?? DateTime.now().millisecondsSinceEpoch.toString();
    submission['id'] = id;
    submission['status'] = submission['status'] ?? 'جديد';
    _challengeSubmissions.removeWhere((s) => s['id'] == id);
    _challengeSubmissions.insert(0, submission);
    await _saveChallengeSubmissions();

    if (isFirebaseReady) {
      try {
        await _firestore.collection('challenge_submissions').doc(id).set(submission, SetOptions(merge: true));
      } catch (e) {
        debugPrint("Firestore addChallengeSubmission error: $e");
      }
    }

    final email = submission['email']?.toString();
    if (email != null && email.isNotEmpty) {
      final mIdx = _members.indexWhere((m) => m['email'] == email);
      if (mIdx != -1) {
        _members[mIdx]['challengesCount'] = (_members[mIdx]['challengesCount'] ?? 0) + 1;
        _members[mIdx]['lastActive'] = 'الآن';
        await _saveMembers();
      }
    }
    notifyListeners();
  }

  Future<void> updateChallengeSubmissionStatus(String id, String status) async {
    final idx = _challengeSubmissions.indexWhere((s) => s['id'] == id);
    if (idx != -1) {
      _challengeSubmissions[idx]['status'] = status;
      await _saveChallengeSubmissions();
      if (isFirebaseReady) {
        try {
          await _firestore.collection('challenge_submissions').doc(id).set({'status': status}, SetOptions(merge: true));
        } catch (e) {
          debugPrint("Firestore updateChallengeSubmissionStatus error: $e");
        }
      }
      notifyListeners();
    }
  }

  Future<void> deleteChallengeSubmission(String id) async {
    _challengeSubmissions.removeWhere((s) => s['id'] == id);
    await _saveChallengeSubmissions();
    if (isFirebaseReady) {
      try {
        await _firestore.collection('challenge_submissions').doc(id).delete();
      } catch (e) {
        debugPrint("Firestore deleteChallengeSubmission error: $e");
      }
    }
    notifyListeners();
  }

  Future<void> _saveChallengeSubmissions() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('site_challenge_submissions', jsonEncode(_challengeSubmissions));
  }

  Future<void> setWeeklyChallenge(Map<String, dynamic>? challenge) async {
    _weeklyChallenge = challenge;
    final prefs = await SharedPreferences.getInstance();
    if (challenge == null) {
      await prefs.remove('site_weekly_challenge');
    } else {
      await prefs.setString('site_weekly_challenge', jsonEncode(challenge));
    }
    notifyListeners();
  }

  // --- Quiz Questions CRUD ---
  Future<void> addQuizQuestion(Map<String, dynamic> question) async {
    question['id'] = DateTime.now().millisecondsSinceEpoch.toString();
    _quizQuestions.add(question);
    await _saveQuizQuestions();
    notifyListeners();
  }

  Future<void> updateQuizQuestion(String id, Map<String, dynamic> updated) async {
    final idx = _quizQuestions.indexWhere((q) => q['id'] == id);
    if (idx != -1) {
      _quizQuestions[idx] = updated;
      await _saveQuizQuestions();
      notifyListeners();
    }
  }

  Future<void> deleteQuizQuestion(String id) async {
    _quizQuestions.removeWhere((q) => q['id'] == id);
    await _saveQuizQuestions();
    notifyListeners();
  }

  Future<void> _saveQuizQuestions() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('site_quiz_questions', jsonEncode(_quizQuestions));
  }

  // --- Recording Lessons CRUD (استوديو التصوير) ---
  Future<void> addRecordingLesson(Map<String, dynamic> lesson) async {
    final id = lesson['id']?.toString() ?? 'rec_${DateTime.now().millisecondsSinceEpoch}';
    lesson['id'] = id;
    if (lesson['createdAt'] == null) {
      lesson['createdAt'] = DateTime.now().toIso8601String();
    }
    if (lesson['date'] == null) {
      final now = DateTime.now();
      lesson['date'] = "${now.year}-${now.month.toString().padLeft(2, '0')}-${now.day.toString().padLeft(2, '0')}";
    }
    _recordingLessons.add(lesson);
    await _saveRecordingLessons();
    notifyListeners();

    if (isFirebaseReady) {
      try {
        await _firestore.collection('recording_lessons').doc(id).set(lesson, SetOptions(merge: true));
      } catch (e) {
        debugPrint("Firestore addRecordingLesson error: $e");
      }
    }
  }

  Future<void> updateRecordingLesson(String id, Map<String, dynamic> updated) async {
    final idx = _recordingLessons.indexWhere((r) => r['id'] == id);
    if (idx != -1) {
      updated['id'] = id;
      _recordingLessons[idx] = updated;
      await _saveRecordingLessons();
      notifyListeners();

      if (isFirebaseReady) {
        try {
          await _firestore.collection('recording_lessons').doc(id).set(updated, SetOptions(merge: true));
        } catch (e) {
          debugPrint("Firestore updateRecordingLesson error: $e");
        }
      }
    }
  }

  Future<void> deleteRecordingLesson(String id) async {
    _recordingLessons.removeWhere((r) => r['id'] == id);
    await _saveRecordingLessons();
    notifyListeners();

    if (isFirebaseReady) {
      try {
        await _firestore.collection('recording_lessons').doc(id).delete();
      } catch (e) {
        debugPrint("Firestore deleteRecordingLesson error: $e");
      }
    }
  }

  Future<void> _saveRecordingLessons() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('site_recording_lessons', jsonEncode(_recordingLessons));
  }

  // =========================================================================
  // ENROLLMENT & LESSON PROGRESS TRACKING
  // =========================================================================
  Future<void> enrollInCourse({
    required String courseId,
    required String userId,
    String? userEmail,
    String? userName,
    bool isCurriculum = false,
  }) async {
    final enrollmentData = {
      'courseId': courseId,
      'userId': userId,
      'userEmail': userEmail ?? '',
      'userName': userName ?? '',
      'isCurriculum': isCurriculum,
      'enrolledAt': DateTime.now().toIso8601String(),
    };

    final prefs = await SharedPreferences.getInstance();
    final key = 'enrollment_${userId}_$courseId';
    await prefs.setString(key, jsonEncode(enrollmentData));

    final listKey = 'user_enrolled_courses_$userId';
    final currentList = prefs.getStringList(listKey) ?? [];
    if (!currentList.contains(courseId)) {
      currentList.add(courseId);
      await prefs.setStringList(listKey, currentList);
    }

    notifyListeners();

    if (isFirebaseReady) {
      try {
        await _firestore
            .collection('users')
            .doc(userId)
            .collection('enrollments')
            .doc(courseId)
            .set(enrollmentData, SetOptions(merge: true));

        await _firestore
            .collection('enrollments')
            .doc('${userId}_$courseId')
            .set(enrollmentData, SetOptions(merge: true));
      } catch (e) {
        debugPrint("Firestore enrollInCourse error: $e");
      }
    }
  }

  Future<bool> isEnrolled({required String courseId, required String userId}) async {
    if (userId.isEmpty || courseId.isEmpty) return false;
    final prefs = await SharedPreferences.getInstance();
    final key = 'enrollment_${userId}_$courseId';
    if (prefs.containsKey(key)) return true;

    if (isFirebaseReady) {
      try {
        final doc = await _firestore
            .collection('users')
            .doc(userId)
            .collection('enrollments')
            .doc(courseId)
            .get();
        if (doc.exists) {
          await prefs.setString(key, jsonEncode(doc.data()));
          return true;
        }
      } catch (e) {
        debugPrint("Firestore isEnrolled check error: $e");
      }
    }
    return false;
  }

  Future<void> markLessonWatched({
    required String courseId,
    required String lessonId,
    required String userId,
    String? lessonTitle,
    String? courseTitle,
  }) async {
    if (userId.isEmpty || courseId.isEmpty || lessonId.isEmpty) return;
    final prefs = await SharedPreferences.getInstance();
    final key = 'watched_${userId}_${courseId}_$lessonId';
    await prefs.setBool(key, true);

    final watchedListKey = 'watched_lessons_${userId}_$courseId';
    final currentList = prefs.getStringList(watchedListKey) ?? [];
    if (!currentList.contains(lessonId)) {
      currentList.add(lessonId);
      await prefs.setStringList(watchedListKey, currentList);
    }

    notifyListeners();

    if (isFirebaseReady) {
      try {
        await _firestore
            .collection('users')
            .doc(userId)
            .collection('enrollments')
            .doc(courseId)
            .set({
          'courseId': courseId,
          if (courseTitle != null && courseTitle.isNotEmpty) 'courseTitle': courseTitle,
          'watchedLessons': FieldValue.arrayUnion([lessonId]),
          'lastWatchedAt': DateTime.now().toIso8601String(),
          'lastLessonId': lessonId,
          if (lessonTitle != null && lessonTitle.isNotEmpty) 'lastLessonTitle': lessonTitle,
        }, SetOptions(merge: true));

        await _firestore
            .collection('users')
            .doc(userId)
            .collection('watched_lessons')
            .doc('${courseId}_$lessonId')
            .set({
          'courseId': courseId,
          'lessonId': lessonId,
          if (courseTitle != null && courseTitle.isNotEmpty) 'courseTitle': courseTitle,
          if (lessonTitle != null && lessonTitle.isNotEmpty) 'lessonTitle': lessonTitle,
          'watchedAt': DateTime.now().toIso8601String(),
        }, SetOptions(merge: true));
      } catch (e) {
        debugPrint("Firestore markLessonWatched error: $e");
      }

      // Trigger gamification points (المرحلة السابعة: احتساب نقاط الدرس والكورس)
      try {
        GamificationService.instance.awardLessonCompletion(lessonId);
        final cIdx = _courses.indexWhere((c) => c['id'] == courseId);
        if (cIdx != -1) {
          final cLessons = (_courses[cIdx]['lessons'] as List?) ?? [];
          if (cLessons.isNotEmpty) {
            final allWatched = cLessons.every((l) => currentList.contains(l['id']));
            if (allWatched) {
              GamificationService.instance.awardCourseCompletion(courseId);
            }
          }
        }
      } catch (_) {}
    }
  }

  Future<List<String>> getWatchedLessons({required String courseId, required String userId}) async {
    if (userId.isEmpty || courseId.isEmpty) return [];
    final prefs = await SharedPreferences.getInstance();
    final watchedListKey = 'watched_lessons_${userId}_$courseId';
    return prefs.getStringList(watchedListKey) ?? [];
  }

  // =========================================================================
  // COURSE PURCHASE REQUESTS
  // =========================================================================
  Future<void> submitPurchaseRequest({
    required String courseId,
    required String courseTitle,
    required dynamic price,
    required String paymentMethod,
    required String senderPhone,
    required String userId,
    required String userEmail,
    String notes = '',
  }) async {
    final req = {
      'courseId': courseId,
      'courseTitle': courseTitle,
      'price': price,
      'paymentMethod': paymentMethod,
      'senderPhone': senderPhone,
      'userId': userId,
      'userEmail': userEmail,
      'notes': notes,
      'status': 'قيد المراجعة',
      'createdAt': DateTime.now().toIso8601String(),
    };

    if (isFirebaseReady) {
      try {
        await _firestore.collection('purchase_requests').add(req);
      } catch (e) {
        debugPrint("Firestore submitPurchaseRequest error: $e");
      }
    }
  }

  // =========================================================================
  // OFFICIAL COURSES SYNC WITH FIRESTORE
  // =========================================================================
  Future<void> syncOfficialCoursesToFirestore() async {
    if (!isFirebaseReady) return;
    try {
      for (final off in officialPlatformCourses) {
        final cid = off['id'].toString();
        final existing = _courses.firstWhere((c) => c['id'] == cid, orElse: () => <String, dynamic>{});
        final lessons = List<Map<String, dynamic>>.from(existing['lessons'] ?? []);

        final data = Map<String, dynamic>.from(off);
        data['lessons'] = lessons;
        data['updatedAt'] = DateTime.now().toIso8601String();

        await _firestore.collection('courses').doc(cid).set(data, SetOptions(merge: true));

        // Sync individual lessons to subcollection
        for (final l in lessons) {
          final lid = (l['id'] ?? '').toString();
          if (lid.isNotEmpty) {
            await _firestore
                .collection('courses')
                .doc(cid)
                .collection('lessons')
                .doc(lid)
                .set(l, SetOptions(merge: true));
          }
        }
      }
      debugPrint("Successfully synced 8 official courses to Firestore!");
    } catch (e) {
      debugPrint("Error syncing official courses to Firestore: $e");
    }
  }

  /// Clean up legacy/unused collections from Firestore as requested by user
  Future<int> cleanupLegacyCollections() async {
    if (!isFirebaseReady) return 0;
    int deleted = 0;
    final legacyCollections = ['course_categories', 'lesson_categories', 'lesson_playlists', 'kids_sessions_code', 'recording_lessons'];
    for (final coll in legacyCollections) {
      try {
        final snap = await _firestore.collection(coll).get();
        for (final doc in snap.docs) {
          await doc.reference.delete();
          deleted++;
        }
      } catch (e) {
        debugPrint("Error cleaning collection $coll: $e");
      }
    }
    return deleted;
  }

  // =========================================================================
  // ONE-TIME QUIZ SUBMISSION PER USER & ACHIEVEMENTS SYNC
  // =========================================================================
  Future<bool> hasUserSubmittedQuiz({required String quizId, required String userId}) async {
    if (userId.isEmpty || quizId.isEmpty) return false;
    final prefs = await SharedPreferences.getInstance();
    if (prefs.getBool('quiz_done_${userId}_$quizId') == true) return true;

    if (isFirebaseReady) {
      try {
        final doc = await _firestore.collection('users').doc(userId).collection('quizzes').doc(quizId).get();
        if (doc.exists) {
          await prefs.setBool('quiz_done_${userId}_$quizId', true);
          return true;
        }
      } catch (e) {
        debugPrint("Check quiz submitted error: $e");
      }
    }
    return false;
  }

  Future<Map<String, dynamic>?> getUserQuizResult({required String quizId, required String userId}) async {
    if (userId.isEmpty || quizId.isEmpty) return null;
    if (isFirebaseReady) {
      try {
        final doc = await _firestore.collection('users').doc(userId).collection('quizzes').doc(quizId).get();
        if (doc.exists && doc.data() != null) {
          return doc.data();
        }
      } catch (_) {}
    }
    return null;
  }

  Future<void> submitQuizResult({
    required String quizId,
    required String quizTitle,
    required String courseId,
    required String userId,
    required String userName,
    required int score,
    required int totalQuestions,
  }) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool('quiz_done_${userId}_$quizId', true);

    final percentage = totalQuestions > 0 ? (score / totalQuestions) * 100 : 0.0;
    final dateStr = "${DateTime.now().year}-${DateTime.now().month.toString().padLeft(2, '0')}-${DateTime.now().day.toString().padLeft(2, '0')}";
    final nowIso = DateTime.now().toIso8601String();

    final quizData = {
      'quizId': quizId,
      'quizTitle': quizTitle,
      'courseId': courseId,
      'score': score,
      'totalQuestions': totalQuestions,
      'percentage': percentage,
      'date': dateStr,
      'createdAt': nowIso,
    };

    if (isFirebaseReady) {
      try {
        // 1. Save to user's quizzes subcollection (for "إنجازاتي")
        await _firestore
            .collection('users')
            .doc(userId)
            .collection('quizzes')
            .doc(quizId)
            .set(quizData, SetOptions(merge: true));

        // 2. Increment user quizzes count & update last active
        await _firestore.collection('users').doc(userId).set({
          'quizzesCount': FieldValue.increment(1),
          'lastActive': nowIso,
        }, SetOptions(merge: true));

        // 3. Global submissions for admin dashboard
        final subId = '${userId}_$quizId';
        await _firestore.collection('quiz_submissions').doc(subId).set({
          ...quizData,
          'uid': userId,
          'studentName': userName,
        }, SetOptions(merge: true));
      } catch (e) {
        debugPrint("Firestore submitQuizResult error: $e");
      }
    }

    _quizSubmissions.removeWhere((s) => s['id'] == '${userId}_$quizId');
    _quizSubmissions.insert(0, {
      ...quizData,
      'id': '${userId}_$quizId',
      'uid': userId,
      'studentName': userName,
    });
    await _saveQuizSubmissions();
    notifyListeners();
  }

}
