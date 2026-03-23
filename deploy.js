const { REST, Routes } = require('discord.js');
require('dotenv').config();

const commands = [
    {
        name: 'رتبتي',
        description: 'يعرض مستواك ونقاطك الحالية'
    },
    {
        name: 'الترتيب',
        description: 'يعرض ترتيب المستويات في السيرفر'
    }
];

// زيادة وقت المهلة إلى 30 ثانية
const rest = new REST({ 
    version: '10',
    timeout: 30000 // 30 ثانية (بدلاً من 10 ثواني)
}).setToken(process.env.TOKEN);

(async () => {
    try {
        console.log('🔄 جاري تسجيل الأوامر...');
        console.log('TOKEN:', process.env.TOKEN ? '✅ موجود' : '❌ غير موجود');
        console.log('CLIENT_ID:', process.env.CLIENT_ID ? '✅ موجود' : '❌ غير موجود');
        
        // محاولة الاتصال مع إعادة المحاولة
        let retries = 3;
        let success = false;
        
        while (retries > 0 && !success) {
            try {
                await rest.put(
                    Routes.applicationCommands(process.env.CLIENT_ID),
                    { body: commands }
                );
                console.log('✅ تم تسجيل الأوامر بنجاح!');
                success = true;
            } catch (error) {
                retries--;
                if (retries === 0) throw error;
                console.log(`⚠️ فشل الاتصال، إعادة المحاولة... (${retries} محاولات متبقية)`);
                await new Promise(resolve => setTimeout(resolve, 5000)); // انتظر 5 ثواني
            }
        }
    } catch (error) {
        console.error('❌ خطأ في تسجيل الأوامر:', error.message);
        console.log('\n📋 نصائح للحل:');
        console.log('1. تأكد من اتصالك بالإنترنت');
        console.log('2. جرب تعطيل جدار الحماية مؤقتاً');
        console.log('3. تأكد من أن discord.com يعمل في المتصفح');
        console.log('4. جرب تغيير DNS إلى 8.8.8.8');
        console.log('5. أعد تشغيل الراوتر والجهاز');
    }
})();