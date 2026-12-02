// ignore_for_file: avoid_web_libraries_in_flutter, deprecated_member_use
import 'dart:html' as html;
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../theme/app_theme.dart';
import '../widgets/unified_app_bar.dart';
import '../widgets/embedded_iframe/embedded_iframe.dart';

class GameCategoryItem {
  final String id;
  final String name;
  final IconData icon;
  final Color color;
  final String description;

  const GameCategoryItem({
    required this.id,
    required this.name,
    required this.icon,
    required this.color,
    required this.description,
  });
}

const List<GameCategoryItem> _gameCategories = [
  GameCategoryItem(
    id: 'all',
    name: 'الكل',
    icon: Icons.apps_rounded,
    color: Color(0xFF0284C7),
    description: 'جميع الألعاب التعليمية وثلاثية الأبعاد',
  ),
  GameCategoryItem(
    id: 'memory',
    name: 'الذاكرة',
    icon: Icons.psychology_rounded,
    color: Color(0xFF8B5CF6),
    description: 'ألعاب تقوية وتنشيط الذاكرة البصرية والتسلسلية',
  ),
  GameCategoryItem(
    id: 'logic',
    name: 'المنطق',
    icon: Icons.extension_rounded,
    color: Color(0xFF06B6D4),
    description: 'ألغاز برمجية وتحديات التفكير الاستنتاجي',
  ),
  GameCategoryItem(
    id: 'math',
    name: 'الرياضيات',
    icon: Icons.calculate_rounded,
    color: Color(0xFF10B981),
    description: 'حسابات رياضية سريعة وممتعة بطريقة تفاعلية',
  ),
  GameCategoryItem(
    id: 'shape',
    name: 'الأشكال',
    icon: Icons.category_rounded,
    color: Color(0xFFF59E0B),
    description: 'تميز الأشكال الهندسية والأنماط ثلاثية الأبعاد',
  ),
  GameCategoryItem(
    id: 'focus',
    name: 'التركيز',
    icon: Icons.center_focus_strong_rounded,
    color: Color(0xFFEC4899),
    description: 'ألعاب سرعة البديهة والتركيز البصري العالي',
  ),
  GameCategoryItem(
    id: 'word',
    name: 'الكلمات',
    icon: Icons.spellcheck_rounded,
    color: Color(0xFF6366F1),
    description: 'تكوين الكلمات اللغوية وحل الألغاز النصية',
  ),
  GameCategoryItem(
    id: 'create',
    name: 'الإبداع',
    icon: Icons.palette_rounded,
    color: Color(0xFFF97316),
    description: 'ألعاب التفكير الابتكاري والتشكيل الإبداعي',
  ),
  GameCategoryItem(
    id: 'brain',
    name: 'الذكاء',
    icon: Icons.smart_toy_rounded,
    color: Color(0xFF14B8A6),
    description: 'تحديات ذكاء متقدمة تجمع بين كل المهارات',
  ),
];

class GameCardItem {
  final String id;
  final String name;
  final String sub;
  final String cat;
  final String? url;
  final bool isNew;

  const GameCardItem({
    required this.id,
    required this.name,
    this.sub = '',
    required this.cat,
    this.url,
    this.isNew = false,
  });
}

/// كل الألعاب في كروت جوه الصفحة نفسها.
/// ألعاب المكتبة بتتفتح من /games/index.html باللعبة المطلوبة،
/// وأي لعبة جديدة بملف مستقل بتحط رابطها في url.
const List<GameCardItem> _games = [
  GameCardItem(
    id: 'bug-hunter',
    name: 'صائد الأخطاء',
    sub: 'اصطد الخطأ في كود بايثون · ١٠ مستويات',
    cat: 'logic',
    url: '/games/bug-hunter.html',
    isNew: true,
  ),
  GameCardItem(
    id: 'chess',
    name: 'الشطرنج',
    sub: 'إنت ضد الكمبيوتر',
    cat: 'brain',
  ),
  GameCardItem(
    id: 'memory',
    name: 'مطابقة الذاكرة',
    sub: '٦ أزواج',
    cat: 'memory',
  ),
  GameCardItem(
    id: 'simon',
    name: 'سيمون الألوان',
    sub: 'تذكر التسلسل',
    cat: 'memory',
  ),
  GameCardItem(
    id: 'cubes',
    name: 'مكعبات الأنماط',
    sub: 'نمط +١',
    cat: 'logic',
  ),
  GameCardItem(
    id: 'numbers',
    name: 'الأرقام الضايعة',
    sub: 'كمّل السلسلة',
    cat: 'math',
  ),
  GameCardItem(
    id: 'catch',
    name: 'اصطاد الشكل',
    sub: 'السرعة والتركيز',
    cat: 'focus',
  ),
  GameCardItem(
    id: 'maze',
    name: 'المتاهة',
    sub: '',
    cat: 'shape',
  ),
  GameCardItem(
    id: 'missing',
    name: 'مين الناقص',
    sub: '٤ أشكال',
    cat: 'memory',
  ),
  GameCardItem(
    id: 'patterns',
    name: 'تكرار الأنماط',
    sub: '٨ جولات',
    cat: 'memory',
  ),
  GameCardItem(
    id: 'sounds',
    name: 'ذاكرة الأصوات',
    sub: '',
    cat: 'memory',
  ),
  GameCardItem(
    id: 'orderpics',
    name: 'ترتيب الصور',
    sub: '',
    cat: 'memory',
  ),
  GameCardItem(
    id: 'hidden',
    name: 'الشكل المخفي',
    sub: '',
    cat: 'memory',
  ),
  GameCardItem(
    id: 'recallnum',
    name: 'تذكر الأرقام',
    sub: '',
    cat: 'memory',
  ),
  GameCardItem(
    id: 'next',
    name: 'اللي جاي بعدين',
    sub: 'كمّل الأرقام',
    cat: 'logic',
  ),
  GameCardItem(
    id: 'odd',
    name: 'مين المختلف',
    sub: '٨ جولات',
    cat: 'logic',
  ),
  GameCardItem(
    id: 'seq',
    name: 'الترتيب الصح',
    sub: '',
    cat: 'logic',
  ),
  GameCardItem(
    id: 'scale',
    name: 'الميزان',
    sub: '',
    cat: 'logic',
  ),
  GameCardItem(
    id: 'heavy',
    name: 'الأثقل والأخف',
    sub: 'مين الأتقل',
    cat: 'logic',
  ),
  GameCardItem(
    id: 'riddles',
    name: 'ألغاز مصورة',
    sub: '',
    cat: 'logic',
  ),
  GameCardItem(
    id: 'chain',
    name: 'تكملة السلسلة',
    sub: '',
    cat: 'logic',
  ),
  GameCardItem(
    id: 'liar',
    name: 'مين بيكدب',
    sub: 'الشكل الدخيل',
    cat: 'logic',
  ),
  GameCardItem(
    id: 'add',
    name: 'الجمع السريع',
    sub: 'جمع سريع',
    cat: 'math',
  ),
  GameCardItem(
    id: 'sub',
    name: 'الطرح',
    sub: 'طرح',
    cat: 'math',
  ),
  GameCardItem(
    id: 'count',
    name: 'العد بالمكعبات',
    sub: 'عدّ المكعبات',
    cat: 'math',
  ),
  GameCardItem(
    id: 'compare',
    name: 'الأكبر والأصغر',
    sub: 'كبير وصغير',
    cat: 'math',
  ),
  GameCardItem(
    id: 'mult',
    name: 'الضرب بالمصفوفة',
    sub: 'ضرب بالمصفوفة',
    cat: 'math',
  ),
  GameCardItem(
    id: 'missingnum',
    name: 'العدد الناقص',
    sub: 'العدد الناقص',
    cat: 'math',
  ),
  GameCardItem(
    id: 'fractions',
    name: 'الكسور بالبيتزا',
    sub: 'الجزء الملوّن',
    cat: 'math',
  ),
  GameCardItem(
    id: 'shapes',
    name: 'أشكال وألوان',
    sub: 'أشكال وألوان',
    cat: 'shape',
  ),
  GameCardItem(
    id: 'tangram',
    name: 'التانجرام',
    sub: '',
    cat: 'shape',
  ),
  GameCardItem(
    id: 'shadow',
    name: 'الظل الصح',
    sub: 'طابق الظل',
    cat: 'shape',
  ),
  GameCardItem(
    id: 'netcube',
    name: 'المكعب المفتوح',
    sub: '',
    cat: 'shape',
  ),
  GameCardItem(
    id: 'mirror',
    name: 'الانعكاس',
    sub: '',
    cat: 'shape',
  ),
  GameCardItem(
    id: 'piece',
    name: 'القطعة الناقصة',
    sub: '',
    cat: 'shape',
  ),
  GameCardItem(
    id: 'areas',
    name: 'بناء المساحات',
    sub: '',
    cat: 'shape',
  ),
  GameCardItem(
    id: 'diff',
    name: 'الفروقات',
    sub: 'لاقي الفرق',
    cat: 'focus',
  ),
  GameCardItem(
    id: 'tapseen',
    name: 'اضغط لما تشوف',
    sub: 'اللون الصح',
    cat: 'focus',
  ),
  GameCardItem(
    id: 'follow',
    name: 'اتبع النور',
    sub: '',
    cat: 'focus',
  ),
  GameCardItem(
    id: 'numseq',
    name: 'الأرقام المتسلسلة',
    sub: '+٣ كل مرة',
    cat: 'focus',
  ),
  GameCardItem(
    id: 'eagle',
    name: 'عين الصقر',
    sub: 'لاقي الشكل',
    cat: 'focus',
  ),
  GameCardItem(
    id: 'letter',
    name: 'الحرف الناقص',
    sub: '',
    cat: 'word',
  ),
  GameCardItem(
    id: 'matchword',
    name: 'وصّل الكلمة بالصورة',
    sub: '',
    cat: 'word',
  ),
  GameCardItem(
    id: 'flipword',
    name: 'الكلمة المقلوبة',
    sub: '',
    cat: 'word',
  ),
  GameCardItem(
    id: 'scramble',
    name: 'الحروف المبعثرة',
    sub: '',
    cat: 'word',
  ),
  GameCardItem(
    id: 'opposite',
    name: 'عكس الكلمة',
    sub: '',
    cat: 'word',
  ),
  GameCardItem(
    id: 'plural',
    name: 'الجمع والمفرد',
    sub: '',
    cat: 'word',
  ),
  GameCardItem(
    id: 'bridge',
    name: 'لغز الجسر',
    sub: '',
    cat: 'create',
  ),
  GameCardItem(
    id: 'steps',
    name: 'رتب الخطوات',
    sub: '',
    cat: 'create',
  ),
  GameCardItem(
    id: 'story',
    name: 'القصة الناقصة',
    sub: '',
    cat: 'create',
  ),
  GameCardItem(
    id: 'flag',
    name: 'صمم العلم',
    sub: '',
    cat: 'create',
  ),
  GameCardItem(
    id: 'machine',
    name: 'الآلة البسيطة',
    sub: '',
    cat: 'create',
  ),
  GameCardItem(
    id: 'tictactoe',
    name: 'إكس أو',
    sub: 'إنت X ضد الكمبيوتر',
    cat: 'brain',
  ),
  GameCardItem(
    id: 'connect4',
    name: 'أربعة في صف',
    sub: 'وصّل ٤ قرص ضد الكمبيوتر',
    cat: 'brain',
  ),
  GameCardItem(
    id: 'hanoi',
    name: 'أبراج هانوي',
    sub: 'انقل الأقراص للعمود التاني',
    cat: 'brain',
  ),
  GameCardItem(
    id: 'slide',
    name: 'لغز الأرقام',
    sub: 'رتّب الأرقام من ١ لـ ٨',
    cat: 'brain',
  ),
  GameCardItem(
    id: 'sudoku',
    name: 'سودوكو مصغّر',
    sub: 'كل رقم مرة واحدة في الصف والعمود والمربع',
    cat: 'brain',
  ),
  GameCardItem(
    id: 'lights',
    name: 'طفّي النور',
    sub: 'اطفي كل المربعات المنوّرة',
    cat: 'brain',
  ),
  GameCardItem(
    id: 'nim',
    name: 'لعبة العيدان',
    sub: 'اللي ياخد آخر عود يكسب',
    cat: 'brain',
  ),
  GameCardItem(
    id: 'reversi',
    name: 'ريفرسي',
    sub: 'اقلب أقراص الكمبيوتر للونك',
    cat: 'brain',
  ),
];

String _gameUrlFor(GameCardItem g) =>
    g.url ?? '/games/index.html?game=${g.id}&embed=1';

GameCategoryItem _catOf(String id) {
  for (final c in _gameCategories) {
    if (c.id == id) return c;
  }
  return _gameCategories[1];
}

class GamesPage extends StatefulWidget {
  const GamesPage({super.key});

  @override
  State<GamesPage> createState() => _GamesPageState();
}

class _GamesPageState extends State<GamesPage> {
  String _selectedCategory = 'all';
  GameCardItem? _active;
  int _reloadTick = 0;

  List<GameCardItem> get _filteredGames {
    if (_selectedCategory == 'all') return _games;
    return _games.where((g) => g.cat == _selectedCategory).toList();
  }

  void _openGame(GameCardItem g) {
    setState(() {
      _active = g;
      _reloadTick = 0;
    });
  }

  void _closeGame() {
    setState(() {
      _active = null;
    });
  }

  void _openInNewTab(GameCardItem g) {
    if (kIsWeb) {
      html.window.open(_gameUrlFor(g), '_blank');
    }
  }

  @override
  Widget build(BuildContext context) {
    final screenWidth = MediaQuery.of(context).size.width;
    final isMobile = screenWidth < 850;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    return Directionality(
      textDirection: TextDirection.rtl,
      child: Scaffold(
        backgroundColor: isDark ? AppColors.bgDark : AppColors.bgLight,
        endDrawer: isMobile ? const UnifiedAppDrawer(currentRoute: '/games') : null,
        body: SelectionArea(
          child: SafeArea(
            child: Column(
              children: [
                if (_active == null)
                  UnifiedAppHeader(
                  currentRoute: '/games',
                  pageTitle: 'الألعاب — ألعاب برمجية وذكاء تفاعلية',
                  showBackButton: true,
                  onBack: () {
                    if (Navigator.of(context).canPop()) {
                      Navigator.of(context).pop();
                    } else {
                      Navigator.of(context).pushReplacementNamed('/');
                    }
                  },
                ),
                Expanded(
                  child: _active == null
                      ? _buildLibrary(isMobile: isMobile, isDark: isDark)
                      : _buildPlayer(game: _active!, isMobile: isMobile, isDark: isDark),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildLibrary({required bool isMobile, required bool isDark}) {
    return SingleChildScrollView(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Container(
            padding: EdgeInsets.symmetric(
              horizontal: isMobile ? 20 : 48,
              vertical: isMobile ? 26 : 38,
            ),
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topRight,
                end: Alignment.bottomLeft,
                colors: isDark
                    ? [const Color(0xFF0F172A), const Color(0xFF1E293B)]
                    : [const Color(0xFFEFF6FF), const Color(0xFFE0F2FE)],
              ),
              border: Border(
                bottom: BorderSide(
                  color: isDark ? AppColors.borderDark : AppColors.borderLight,
                ),
              ),
            ),
            child: Center(
              child: Container(
                constraints: const BoxConstraints(maxWidth: 1100),
                child: Column(
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
                      decoration: BoxDecoration(
                        color: const Color(0xFF00E5FF).withOpacity(0.12),
                        borderRadius: BorderRadius.circular(20),
                        border: Border.all(
                          color: const Color(0xFF00E5FF).withOpacity(0.3),
                          width: 1,
                        ),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          const Icon(Icons.sports_esports_rounded,
                              size: 16, color: Color(0xFF0284C7)),
                          const SizedBox(width: 6),
                          Text(
                            "ألعاب ذكاء 3D · من عمر 5 حتى 12 سنة وما فوق",
                            style: GoogleFonts.cairo(
                              fontSize: 12,
                              fontWeight: FontWeight.bold,
                              color: const Color(0xFF0284C7),
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 14),
                    Text(
                      "مكتبة الألعاب التفاعلية ثلاثية الأبعاد",
                      style: GoogleFonts.cairo(
                        fontSize: isMobile ? 25 : 34,
                        fontWeight: FontWeight.w900,
                        color: isDark ? AppColors.textPrimary : AppColors.textPrimaryLight,
                      ),
                      textAlign: TextAlign.center,
                    ),
                    const SizedBox(height: 8),
                    Text(
                      "كل الألعاب في نفس الصفحة — دوس على أي لعبة وتلعبها في الحال، مجاناً وبدون تحميل",
                      style: GoogleFonts.cairo(
                        fontSize: isMobile ? 13 : 15,
                        color: isDark ? AppColors.textSecondary : AppColors.textSecondaryLight,
                        height: 1.6,
                      ),
                      textAlign: TextAlign.center,
                    ),
                    const SizedBox(height: 18),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      alignment: WrapAlignment.center,
                      children: _gameCategories.map((cat) {
                        final isSelected = _selectedCategory == cat.id;
                        return ChoiceChip(
                          avatar: Icon(
                            cat.icon,
                            size: 16,
                            color: isSelected ? Colors.white : cat.color,
                          ),
                          label: Text(cat.name),
                          selected: isSelected,
                          onSelected: (selected) {
                            if (selected) {
                              setState(() => _selectedCategory = cat.id);
                            }
                          },
                          labelStyle: GoogleFonts.cairo(
                            fontSize: 13,
                            fontWeight: isSelected ? FontWeight.bold : FontWeight.w600,
                            color: isSelected
                                ? Colors.white
                                : (isDark ? Colors.grey.shade300 : const Color(0xFF334155)),
                          ),
                          selectedColor: const Color(0xFF0284C7),
                          backgroundColor: isDark ? const Color(0xFF1E293B) : Colors.white,
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12),
                            side: BorderSide(
                              color: isSelected
                                  ? const Color(0xFF0284C7)
                                  : (isDark ? AppColors.borderDark : AppColors.borderLight),
                            ),
                          ),
                          showCheckmark: false,
                        );
                      }).toList(),
                    ),
                  ],
                ),
              ),
            ),
          ),
          Padding(
            padding: EdgeInsets.symmetric(
              horizontal: isMobile ? 14 : 36,
              vertical: isMobile ? 16 : 26,
            ),
            child: Center(
              child: Container(
                constraints: const BoxConstraints(maxWidth: 1100),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Align(
                      alignment: Alignment.centerRight,
                      child: Text(
                        '${_filteredGames.length} لعبة',
                        style: GoogleFonts.cairo(
                          fontSize: 13,
                          fontWeight: FontWeight.bold,
                          color: isDark
                              ? AppColors.textSecondary
                              : AppColors.textSecondaryLight,
                        ),
                      ),
                    ),
                    const SizedBox(height: 12),
                    LayoutBuilder(
                      builder: (context, constraints) {
                        final cols = constraints.maxWidth >= 1000
                            ? 5
                            : (constraints.maxWidth >= 780
                                ? 4
                                : (constraints.maxWidth >= 540 ? 3 : 2));
                        const spacing = 12.0;
                        final cardWidth =
                            (constraints.maxWidth - spacing * (cols - 1)) / cols;
                        return Wrap(
                          spacing: spacing,
                          runSpacing: spacing,
                          children: _filteredGames
                              .map((g) => _buildGameCard(g, cardWidth, isDark))
                              .toList(),
                        );
                      },
                    ),
                  ],
                ),
              ),
            ),
          ),
          const UnifiedAppFooter(),
        ],
      ),
    );
  }

  Widget _buildGameCard(GameCardItem g, double width, bool isDark) {
    final cat = _catOf(g.cat);
    return SizedBox(
      width: width,
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          borderRadius: BorderRadius.circular(18),
          onTap: () => _openGame(g),
          child: Container(
            height: 138,
            padding: const EdgeInsets.all(13),
            decoration: BoxDecoration(
              color: isDark ? AppColors.cardDark : Colors.white,
              borderRadius: BorderRadius.circular(18),
              border: Border.all(
                color: isDark ? AppColors.borderDark : AppColors.borderLight,
                width: 1.2,
              ),
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withOpacity(isDark ? 0.3 : 0.06),
                  blurRadius: 14,
                  offset: const Offset(0, 6),
                ),
              ],
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Container(
                      width: 34,
                      height: 34,
                      decoration: BoxDecoration(
                        color: cat.color.withOpacity(0.14),
                        borderRadius: BorderRadius.circular(11),
                      ),
                      child: Icon(cat.icon, size: 19, color: cat.color),
                    ),
                    const Spacer(),
                    if (g.isNew)
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
                        decoration: BoxDecoration(
                          color: const Color(0xFF10B981),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: Text(
                          'جديد',
                          style: GoogleFonts.cairo(
                            fontSize: 9.5,
                            fontWeight: FontWeight.w900,
                            color: Colors.white,
                          ),
                        ),
                      ),
                  ],
                ),
                const Spacer(),
                Text(
                  g.name,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.cairo(
                    fontSize: 13.5,
                    fontWeight: FontWeight.w900,
                    color: isDark ? AppColors.textPrimary : AppColors.textPrimaryLight,
                  ),
                ),
                if (g.sub.isNotEmpty) ...[
                  const SizedBox(height: 2),
                  Text(
                    g.sub,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: GoogleFonts.cairo(
                      fontSize: 10.5,
                      height: 1.35,
                      color: isDark
                          ? AppColors.textSecondary
                          : AppColors.textSecondaryLight,
                    ),
                  ),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildPlayer({
    required GameCardItem game,
    required bool isMobile,
    required bool isDark,
  }) {
    final src = _gameUrlFor(game);
    return Column(
      children: [
        Container(
          padding: EdgeInsets.symmetric(horizontal: isMobile ? 8 : 20, vertical: 6),
          decoration: BoxDecoration(
            color: isDark ? AppColors.cardDark : Colors.white,
            border: Border(
              bottom: BorderSide(
                color: isDark ? AppColors.borderDark : AppColors.borderLight,
              ),
            ),
          ),
          child: Row(
            children: [
              TextButton.icon(
                onPressed: _closeGame,
                style: TextButton.styleFrom(
                  foregroundColor: const Color(0xFF0284C7),
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
                ),
                icon: const Icon(Icons.apps_rounded, size: 20),
                label: Text(
                  isMobile ? 'الألعاب' : 'كل الألعاب',
                  style: GoogleFonts.cairo(fontSize: 13, fontWeight: FontWeight.bold),
                ),
              ),
              const SizedBox(width: 6),
              Expanded(
                child: Text(
                  game.name,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: GoogleFonts.cairo(
                    fontSize: isMobile ? 14 : 16,
                    fontWeight: FontWeight.w900,
                    color: isDark ? AppColors.textPrimary : AppColors.textPrimaryLight,
                  ),
                ),
              ),
              IconButton(
                tooltip: 'إعادة تحميل',
                icon: const Icon(Icons.refresh_rounded, size: 20),
                onPressed: () => setState(() => _reloadTick++),
              ),
              IconButton(
                tooltip: 'فتح في نافذة جديدة',
                icon: const Icon(Icons.open_in_new_rounded, size: 20),
                onPressed: () => _openInNewTab(game),
              ),
            ],
          ),
        ),
        Expanded(
          child: LayoutBuilder(
            builder: (context, constraints) {
              return EmbeddedIframe(
                key: ValueKey('player_${game.id}_$_reloadTick'),
                src: src,
                id: 'game_player_${game.id}_$_reloadTick',
                height: constraints.maxHeight - (isMobile ? 6 : 10),
              );
            },
          ),
        ),
      ],
    );
  }
}
