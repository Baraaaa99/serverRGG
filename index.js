const { Client, GatewayIntentBits, EmbedBuilder, Collection } = require('discord.js');
const fs = require('fs');
require('dotenv').config();

// إنشاء عميل البوت مع إعدادات اتصال محسنة
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ],
    // إعدادات إعادة المحاولة
    rest: {
        timeout: 60000, // زيادة المهلة إلى 60 ثانية
        retries: 10, // إعادة المحاولة 10 مرات
        rejectOnRateLimit: false
    },
    // إعدادات الاتصال
    connectionTimeout: 60000,
    failIfNotExists: false
});

// ملف تخزين البيانات
const DATA_FILE = './data.json';

// دالة لقراءة البيانات من ملف JSON
function readData() {
    try {
        if (fs.existsSync(DATA_FILE)) {
            const data = fs.readFileSync(DATA_FILE, 'utf8');
            return JSON.parse(data);
        }
        return {};
    } catch (error) {
        console.error('❌ خطأ في قراءة الملف:', error);
        return {};
    }
}

// دالة لحفظ البيانات في ملف JSON
function saveData(data) {
    try {
        fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
        return true;
    } catch (error) {
        console.error('❌ خطأ في حفظ البيانات:', error);
        return false;
    }
}

// حساب النقاط المطلوبة للمستوى التالي
function getRequiredXP(level) {
    return 100 * (level * (level + 1)) / 2;
}

// إعطاء نقاط عشوائية بين 5 و 20
function getRandomXP() {
    return Math.floor(Math.random() * 16) + 5;
}

// دالة لرفع المستوى وإرسال إشعار
async function checkLevelUp(userId, guildId, oldLevel, newLevel, xp, message) {
    if (newLevel > oldLevel) {
        try {
            const embed = new EmbedBuilder()
                .setColor('#00FF00')
                .setTitle('🎉 ترقية المستوى! 🎉')
                .setDescription(`مبروك <@${userId}>!`)
                .addFields(
                    { name: 'المستوى الجديد', value: `${newLevel}`, inline: true },
                    { name: 'النقاط الحالية', value: `${xp}/${getRequiredXP(newLevel + 1)}`, inline: true }
                )
                .setFooter({ text: 'استمر في التواصل لرفع مستواك!' })
                .setTimestamp();

            await message.channel.send({ embeds: [embed] });
        } catch (error) {
            console.log('⚠️ فشل إرسال إشعار المستوى:', error.message);
        }
        return true;
    }
    return false;
}

// عند تشغيل البوت
client.once('clientReady', () => {
    console.log(`✅ البوت يعمل كـ ${client.user.tag}`);
    console.log(`📊 تم تحميل البيانات من ${DATA_FILE}`);
    console.log(`🟢 البوت جاهز للاستخدام!`);
});

// منع تكرار النقاط (cooldown)
const cooldown = new Collection();

// الاستماع للرسائل وإعطاء النقاط
client.on('messageCreate', async (message) => {
    if (message.author.bot) return;
    if (!message.guild) return;
    
    const userId = message.author.id;
    const guildId = message.guild.id;
    const key = `${guildId}-${userId}`;
    
    // نظام منع التكرار (30 ثانية)
    if (cooldown.has(key)) {
        const expirationTime = cooldown.get(key) + 30000;
        if (Date.now() < expirationTime) {
            return;
        }
    }
    
    try {
        // قراءة البيانات الحالية
        let data = readData();
        
        if (!data[guildId]) {
            data[guildId] = {};
        }
        if (!data[guildId][userId]) {
            data[guildId][userId] = {
                xp: 0,
                level: 1,
                username: message.author.username
            };
        }
        
        const userData = data[guildId][userId];
        const oldLevel = userData.level;
        
        // إضافة نقاط
        const earnedXP = getRandomXP();
        userData.xp += earnedXP;
        userData.username = message.author.username;
        
        // حساب المستوى الجديد
        let newLevel = userData.level;
        let requiredXP = getRequiredXP(newLevel);
        
        while (userData.xp >= requiredXP) {
            newLevel++;
            requiredXP = getRequiredXP(newLevel);
        }
        
        userData.level = newLevel;
        
        // حفظ البيانات
        saveData(data);
        
        // التحقق من رفع المستوى
        if (newLevel > oldLevel) {
            await checkLevelUp(userId, guildId, oldLevel, newLevel, userData.xp, message);
        }
        
        // إضافة المستخدم لقائمة منع التكرار
        cooldown.set(key, Date.now());
        setTimeout(() => cooldown.delete(key), 30000);
        
    } catch (error) {
        console.log('⚠️ خطأ في معالجة الرسالة:', error.message);
    }
});

// دالة لعمل شريط تقدم
function createProgressBar(percent, length = 20) {
    const filled = Math.floor((percent / 100) * length);
    const empty = length - filled;
    const bar = '█'.repeat(filled) + '░'.repeat(empty);
    return `${bar} ${Math.floor(percent)}%`;
}

// الأوامر
client.on('interactionCreate', async (interaction) => {
    if (!interaction.isCommand()) return;
    
    const { commandName, user, guild } = interaction;
    
    // تأخير الرد لمنع timeout
    await interaction.deferReply().catch(() => {});
    
    try {
        if (commandName === 'رتبتي') {
            const data = readData();
            const userId = user.id;
            const guildId = guild.id;
            
            let userData;
            if (data[guildId] && data[guildId][userId]) {
                userData = data[guildId][userId];
            } else {
                userData = { xp: 0, level: 1 };
            }
            
            const currentXP = userData.xp;
            const currentLevel = userData.level;
            const neededXP = getRequiredXP(currentLevel + 1);
            const xpToNext = neededXP - currentXP;
            
            const embed = new EmbedBuilder()
                .setColor('#0099ff')
                .setTitle(`📊 رتبة ${user.username}`)
                .setThumbnail(user.displayAvatarURL())
                .addFields(
                    { name: '🎯 المستوى', value: `${currentLevel}`, inline: true },
                    { name: '⭐ النقاط', value: `${currentXP}`, inline: true },
                    { name: '📈 المطلوب للمستوى التالي', value: `${xpToNext}`, inline: false }
                )
                .setFooter({ text: 'استمر في المحادثة لرفع مستواك!' })
                .setTimestamp();
            
            const progressPercent = (currentXP / neededXP) * 100;
            const progressBar = createProgressBar(progressPercent);
            embed.addFields({ name: 'التقدم', value: progressBar, inline: false });
            
            await interaction.editReply({ embeds: [embed] }).catch(() => {});
        }
        
        else if (commandName === 'الترتيب') {
            const data = readData();
            const guildId = guild.id;
            
            if (!data[guildId] || Object.keys(data[guildId]).length === 0) {
                return interaction.editReply('📭 لا توجد بيانات لعرضها بعد! أرسل رسائل أولاً.').catch(() => {});
            }
            
            const leaderboard = Object.entries(data[guildId])
                .map(([userId, userData]) => ({
                    userId,
                    username: userData.username || 'مستخدم',
                    level: userData.level,
                    xp: userData.xp
                }))
                .sort((a, b) => {
                    if (a.level !== b.level) return b.level - a.level;
                    return b.xp - a.xp;
                })
                .slice(0, 10);
            
            const embed = new EmbedBuilder()
                .setColor('#FFD700')
                .setTitle('🏆 ترتيب المستويات 🏆')
                .setDescription('أفضل 10 أعضاء في السيرفر')
                .setTimestamp();
            
            if (leaderboard.length === 0) {
                embed.setDescription('لا يوجد أعضاء بعد!');
            } else {
                leaderboard.forEach((user, index) => {
                    const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `${index + 1}.`;
                    embed.addFields({
                        name: `${medal} ${user.username}`,
                        value: `المستوى: ${user.level} | النقاط: ${user.xp}`,
                        inline: false
                    });
                });
            }
            
            await interaction.editReply({ embeds: [embed] }).catch(() => {});
        }
    } catch (error) {
        console.error('❌ خطأ في تنفيذ الأمر:', error.message);
        await interaction.editReply('❌ حدث خطأ أثناء تنفيذ الأمر. الرجاء المحاولة مرة أخرى.').catch(() => {});
    }
});

// إعادة الاتصال التلقائي عند الانقطاع
let reconnectAttempts = 0;
const maxReconnectAttempts = 10;

client.on('shardDisconnect', (event, id) => {
    console.log(`⚠️ تم قطع الاتصال بالشارد ${id}`);
    reconnectAttempts++;
});

client.on('shardReconnecting', (id) => {
    console.log(`🔄 جاري إعادة الاتصال بالشارد ${id}... (محاولة ${reconnectAttempts}/${maxReconnectAttempts})`);
});

client.on('shardReady', (id) => {
    console.log(`✅ الشارد ${id} جاهز`);
    reconnectAttempts = 0;
});

// معالجة أخطاء الاتصال
client.on('error', (error) => {
    if (error.code === 'UND_ERR_CONNECT_TIMEOUT') {
        console.log('⚠️ مهلة الاتصال، البوت يحاول الاستمرار...');
    } else {
        console.error('❌ خطأ:', error.message);
    }
});

// منع البوت من الإغلاق عند الأخطاء
process.on('unhandledRejection', (error) => {
    if (error.code === 'UND_ERR_CONNECT_TIMEOUT') {
        console.log('⚠️ مشكلة مؤقتة في الاتصال، البوت يستمر في العمل...');
    } else {
        console.error('❌ خطأ غير متوقع:', error);
    }
});

// تشغيل البوت مع إعادة محاولة
async function startBot() {
    try {
        await client.login(process.env.TOKEN);
    } catch (error) {
        console.error('❌ فشل تشغيل البوت:', error.message);
        console.log('🔄 جاري إعادة المحاولة بعد 5 ثواني...');
        setTimeout(startBot, 5000);
    }
}

startBot();