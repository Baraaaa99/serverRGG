const { Client, GatewayIntentBits } = require('discord.js');
require('dotenv').config();

const client = new Client({
    intents: [GatewayIntentBits.Guilds]
});

client.once('ready', async () => {
    console.log(`✅ البوت يعمل كـ ${client.user.tag}`);
    console.log(`📊 البوت موجود في ${client.guilds.cache.size} سيرفر`);
    
    // محاولة تسجيل الأوامر من داخل البوت
    try {
        const commands = await client.application.commands.set([
            {
                name: 'رتبتي',
                description: 'يعرض مستواك ونقاطك الحالية'
            },
            {
                name: 'الترتيب',
                description: 'يعرض ترتيب المستويات في السيرفر'
            }
        ]);
        
        console.log(`✅ تم تسجيل ${commands.size} أمر بنجاح!`);
        commands.forEach(cmd => console.log(`- /${cmd.name}`));
        
    } catch (error) {
        console.error('❌ خطأ في تسجيل الأوامر:', error.message);
    }
    
    // إغلاق الاتصال بعد ثواني
    setTimeout(() => {
        console.log('🔄 جاري إغلاق الاتصال...');
        client.destroy();
        process.exit(0);
    }, 5000);
});

client.login(process.env.TOKEN);