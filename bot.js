const { Telegraf } = require('telegraf');
const express = require('express');
const axios = require('axios');

const app = express();
const PORT = process.env.PORT || 3000;

// البوت سيأخذ التوكن من متغيرات البيئة
const bot = new Telegraf(process.env.BOT_TOKEN);

// تخزين مؤقت للاستبيانات
let tempPolls = {};

// أمر البدء
bot.start((ctx) => {
  ctx.reply('مرحباً! أنا بوت إدارة الاستبيانات\n\n' +
    'الأوامر المتاحة:\n' +
    '/newpoll - إنشاء استبيان جديد\n' +
    '/help - المساعدة');
});

// إنشاء استبيان جديد
bot.command('newpoll', (ctx) => {
  ctx.reply('لننشئ استبيان جديد! أرسل لي سؤال الاستبيان:');
  tempPolls[ctx.from.id] = { step: 'question' };
});

// معالجة الرسائل
bot.on('text', (ctx) => {
  const userId = ctx.from.id;
  const userPoll = tempPolls[userId];

  if (!userPoll) return;

  if (userPoll.step === 'question') {
    tempPolls[userId] = {
      step: 'options',
      question: ctx.message.text
    };
    ctx.reply('ممتاز! الآن أرسل خيارات الاستبيان (افصل بينها بفاصلة):\nمثال: نعم, لا, محايد');

  } else if (userPoll.step === 'options') {
    const options = ctx.message.text.split(',').map(opt => opt.trim());
    
    // إرسال الاستبيان إلى القناة
    bot.telegram.sendPoll(process.env.CHANNEL_ID, userPoll.question, options)
      .then((sentPoll) => {
        const pollLink = `https://t.me/${process.env.CHANNEL_USERNAME}/${sentPoll.message_id}`;
        
        // إنشاء رابط المشاركة للواتساب
        const whatsappText = `📊 ${userPoll.question}\n\n📝 شارك في الاستبيان:\n${pollLink}`;
        const whatsappLink = `https://wa.me/?text=${encodeURIComponent(whatsappText)}`;
        
        ctx.reply(`✅ تم نشر الاستبيان بنجاح!\n\n` +
          `📊 السؤال: ${userPoll.question}\n` +
          `🔗 رابط المشاركة للواتساب:\n${whatsappLink}\n\n` +
          `انقر على الرابط أعلاه لمشاركة الاستبيان على واتساب!`);
        
        delete tempPolls[userId];
      })
      .catch((error) => {
        ctx.reply('❌ حدث خطأ في نشر الاستبيان. تأكد من إضافة البوت إلى القناة كمسؤول.');
        console.error(error);
      });
  }
});

// تشغيل البوت
bot.launch().then(() => {
  console.log('✅ البوت يعمل بنجاح!');
});

// خوادم ويب لتشغيل على Render
app.get('/', (req, res) => {
  res.send('🤖 بوت الاستبيانات يعمل بنجاح!');
});

app.listen(PORT, () => {
  console.log(`🚀 الخادم يعمل على المنفذ ${PORT}`);
});
