// ignore_for_file: avoid_web_libraries_in_flutter, deprecated_member_use
import 'dart:async';
import 'dart:html' as html;
import 'dart:ui_web' as ui_web;
import 'package:flutter/material.dart';

final Set<String> _registeredHtmlViews = {};

Widget buildInteractiveHtmlWidget({
  required String rawHtml,
  required String id,
  double height = 750,
}) {
  return AutoResizingHtmlWidget(
    rawHtml: rawHtml,
    id: id,
    defaultHeight: height,
  );
}

class AutoResizingHtmlWidget extends StatefulWidget {
  final String rawHtml;
  final String id;
  final double defaultHeight;

  const AutoResizingHtmlWidget({
    super.key,
    required this.rawHtml,
    required this.id,
    required this.defaultHeight,
  });

  @override
  State<AutoResizingHtmlWidget> createState() => _AutoResizingHtmlWidgetState();
}

class _AutoResizingHtmlWidgetState extends State<AutoResizingHtmlWidget> {
  late double _currentHeight;
  StreamSubscription? _msgSub;
  late final String _viewId;

  @override
  void initState() {
    super.initState();
    // Smart initial height estimation based on text length to prevent jumping
    if (widget.rawHtml.length > 15000) {
      _currentHeight = (widget.rawHtml.length * 0.12).clamp(widget.defaultHeight, 6000.0);
    } else {
      _currentHeight = widget.defaultHeight;
    }

    _viewId = 'interactive_quiz_view_${widget.id}_${widget.rawHtml.hashCode}';

    if (!_registeredHtmlViews.contains(_viewId)) {
      _registeredHtmlViews.add(_viewId);

      final resizeScript = '''
<style>
.article-header p, .article-header .lead { color: rgba(255, 255, 255, 0.92) !important; }
</style>
<script>
(function() {
  function sendHeight() {
    try {
      var body = document.body;
      var htmlElem = document.documentElement;
      var h = Math.max(
        body ? body.scrollHeight : 0,
        body ? body.offsetHeight : 0,
        htmlElem ? htmlElem.clientHeight : 0,
        htmlElem ? htmlElem.scrollHeight : 0,
        htmlElem ? htmlElem.offsetHeight : 0
      );
      if (h > 50) {
        window.parent.postMessage({ type: 'flutter_html_resize', id: '${widget.id}', height: h }, '*');
      }
    } catch(e) {}
  }

  // In-article anchor links (table of contents): scroll inside the article instead of navigating the app
  document.addEventListener('click', function(e) {
    try {
      var a = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (!a) return;
      e.preventDefault();
      var href = a.getAttribute('href') || '';
      if (href.length < 2) return;
      var targetId = decodeURIComponent(href.slice(1));
      var el = document.getElementById(targetId) || document.getElementsByName(targetId)[0];
      if (!el) return;
      var y = el.getBoundingClientRect().top + (window.pageYOffset || 0);
      var sendScroll = function() {
        try {
          var yy = el.getBoundingClientRect().top + (window.pageYOffset || 0);
          window.parent.postMessage({ type: 'flutter_html_scrollto', id: '${widget.id}', y: yy }, '*');
        } catch(err2) {}
      };
      sendScroll();
      setTimeout(sendScroll, 700);
    } catch(err) {}
  }, true);

  // Fast direct mouse wheel scrolling forwarder
  window.addEventListener('wheel', function(e) {
    try {
      window.parent.postMessage({
        type: 'flutter_html_wheel',
        id: '${widget.id}',
        deltaY: e.deltaY,
        deltaX: e.deltaX
      }, '*');
    } catch(err) {}
  }, { passive: true });

  // Ultra-smooth 60-120fps touch scroll forwarder with momentum fling physics for mobile
  var lastTouchY = 0;
  var lastTouchX = 0;
  var velocityY = 0;
  var lastTouchTime = 0;
  var pendingDy = 0;
  var isTouching = false;
  var rafId = null;
  var momentumRafId = null;

  function flushScroll() {
    rafId = null;
    if (Math.abs(pendingDy) > 0.05) {
      try {
        window.parent.postMessage({
          type: 'flutter_html_wheel',
          id: '${widget.id}',
          deltaY: pendingDy
        }, '*');
      } catch(err) {}
      pendingDy = 0;
    }
  }

  window.addEventListener('touchstart', function(e) {
    if (momentumRafId) {
      cancelAnimationFrame(momentumRafId);
      momentumRafId = null;
    }
    if (e.touches && e.touches.length > 0) {
      isTouching = true;
      lastTouchY = e.touches[0].clientY;
      lastTouchX = e.touches[0].clientX;
      lastTouchTime = performance.now();
      velocityY = 0;
      pendingDy = 0;
    }
  }, { passive: true });

  window.addEventListener('touchmove', function(e) {
    if (e.touches && e.touches.length > 0) {
      var currentY = e.touches[0].clientY;
      var currentTime = performance.now();
      var dy = lastTouchY - currentY;
      var dt = currentTime - lastTouchTime;

      if (dt > 0) {
        var instantV = (dy / dt) * 16;
        velocityY = 0.7 * instantV + 0.3 * velocityY;
      }

      lastTouchY = currentY;
      lastTouchTime = currentTime;
      pendingDy += dy;

      if (!rafId) {
        rafId = requestAnimationFrame(flushScroll);
      }
    }
  }, { passive: true });

  window.addEventListener('touchend', function(e) {
    isTouching = false;
    if (rafId) {
      flushScroll();
    }
    if (Math.abs(velocityY) > 1.2) {
      function runMomentum() {
        if (isTouching) return;
        velocityY *= 0.94; // Smooth natural iOS/Android friction decay
        if (Math.abs(velocityY) < 0.25) {
          momentumRafId = null;
          return;
        }
        try {
          window.parent.postMessage({
            type: 'flutter_html_wheel',
            id: '${widget.id}',
            deltaY: velocityY
          }, '*');
        } catch(err) {}
        momentumRafId = requestAnimationFrame(runMomentum);
      }
      momentumRafId = requestAnimationFrame(runMomentum);
    }
  }, { passive: true });

  if (document.readyState === 'complete' || document.readyState === 'interactive') {
    sendHeight();
  } else {
    window.addEventListener('DOMContentLoaded', sendHeight);
  }
  window.addEventListener('load', sendHeight);
  if (window.ResizeObserver && document.body) {
    try {
      new ResizeObserver(sendHeight).observe(document.body);
    } catch(e) {}
  }
  setTimeout(sendHeight, 300);
  setTimeout(sendHeight, 800);
  setTimeout(sendHeight, 1800);
  setTimeout(sendHeight, 3500);
})();
</script>
''';

      var processedHtml = widget.rawHtml;

      // Auto-resolve relative "صوره المقال/N.png" inside HTML
      if (processedHtml.contains('صوره المقال') || processedHtml.contains('صوره%20المقال')) {
        int n = 1;
        if (processedHtml.contains('انطلاقة') || processedHtml.contains('أول لغة')) {
          n = 1;
        } else if (processedHtml.contains('بايثون')) {
          n = 2;
        } else if (processedHtml.contains('سكراتش') || processedHtml.contains('البلوكات') || processedHtml.contains('الليجو')) {
          n = 3;
        }
        processedHtml = processedHtml.replaceAllMapped(
          RegExp(r'["\x27](?:صوره\s*المقال|صوره%20المقال)/(\d+)\.png["\x27]'),
          (m) => '"/images/articles/${n.toString().padLeft(2, '0')}/${m.group(1)}.png"',
        );
      }

      if (processedHtml.contains('</body>')) {
        processedHtml = processedHtml.replaceFirst('</body>', '$resizeScript</body>');
      } else {
        processedHtml += resizeScript;
      }

      ui_web.platformViewRegistry.registerViewFactory(_viewId, (int viewIntId) {
        final iframe = html.IFrameElement()
          ..style.border = 'none'
          ..style.width = '100%'
          ..style.height = '100%'
          ..style.minHeight = '100%'
          ..style.backgroundColor = 'transparent'
          ..style.overflow = 'hidden'
          ..style.touchAction = 'pan-y'
          ..style.willChange = 'transform'
          ..setAttribute('scrolling', 'no')
          ..allow =
              'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen'
          ..allowFullscreen = true
          ..srcdoc = processedHtml;
        return iframe;
      });
    }

    _msgSub = html.window.onMessage.listen((event) {
      try {
        final data = event.data;
        if (data is Map && data['type'] == 'flutter_html_resize' && data['id'] == widget.id) {
          final h = (data['height'] as num?)?.toDouble();
          if (h != null && h > 50 && (h - _currentHeight).abs() > 25) {
            if (mounted) {
              setState(() {
                _currentHeight = h + 25; // padding
              });
            }
          }
        } else if (data is Map && data['type'] == 'flutter_html_scrollto' && data['id'] == widget.id) {
          final y = (data['y'] as num?)?.toDouble() ?? 0.0;
          final scrollable = Scrollable.maybeOf(context);
          final box = context.findRenderObject();
          if (mounted && scrollable != null && box is RenderBox) {
            final pos = scrollable.position;
            final top = box.localToGlobal(Offset.zero).dy;
            final target = (pos.pixels + top + y - 90).clamp(pos.minScrollExtent, pos.maxScrollExtent).toDouble();
            pos.animateTo(target, duration: const Duration(milliseconds: 400), curve: Curves.easeInOut);
          }
        } else if (data is Map && data['type'] == 'flutter_html_wheel' && data['id'] == widget.id) {
          final dy = (data['deltaY'] as num?)?.toDouble() ?? 0.0;
          if (dy != 0.0 && mounted) {
            final scrollable = Scrollable.maybeOf(context);
            if (scrollable != null) {
              final pos = scrollable.position;
              final target = (pos.pixels + dy).clamp(pos.minScrollExtent, pos.maxScrollExtent);
              pos.jumpTo(target);
            }
          }
        }
      } catch (_) {}
    });
  }

  @override
  void dispose() {
    _msgSub?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: _currentHeight,
      width: double.infinity,
      child: HtmlElementView(viewType: _viewId),
    );
  }
}
