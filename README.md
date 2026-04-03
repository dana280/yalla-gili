# 🚀 YallaGili — יאללה גילי!

אפליקציית בריאות אישית לגילי. עם יומן אוכל קולי, עידוד AI, ותפריט לעצלנים.

## 🛠 התקנה מהירה

```bash
npm install
npm run dev
```

## 🌐 דיפלוי לנטליפיי

### אפשרות 1: דרך GitHub
1. העלה את הפרויקט ל-GitHub
2. חבר את ה-repo לנטליפיי
3. הגדרות Build:
   - Build command: `npm run build`
   - Publish directory: `dist`

### אפשרות 2: דרך Netlify CLI
```bash
npm install -g netlify-cli
netlify login
netlify init
netlify deploy --prod
```

### אפשרות 3: Drag & Drop
```bash
npm run build
```
גרור את תיקיית `dist` ישירות ל-Netlify UI.

## 🔑 הגדרת Environment Variables בנטליפיי

כדי שה-AI יעבוד (עידוד אישי + ניתוח אוכל קולי):

1. לך ל-Netlify → Site → Settings → Environment Variables
2. הוסף: `ANTHROPIC_API_KEY` = המפתח שלך מ-console.anthropic.com

## ✨ פיצ'רים
- 🎤 **יומן קולי** — דבר מה אכלת, ה-AI מבין ומחשב קלוריות
- 🍽️ **תפריט מוכן** — ארוחות פשוטות עם זמני הכנה קצרים
- 🏃 **תנועה לעצלנים** — תרגילים בלי ציוד
- 💪 **עידוד AI** — הודעות אישיות לפי מה שעשית היום
- ⚖️ **מעקב משקל** — גרף התקדמות
- 💧 **מעקב מים** — לחיצה אחת להוספת כוס

## 📧 מייל יומי
המייל המעוצב נשלח מהג'ימייל שלך. ראי את הטיוטה שנוצרה.
