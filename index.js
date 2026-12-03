const { Client, GatewayIntentBits } = require('discord.js');
const {
  joinVoiceChannel,
  createAudioPlayer,
  createAudioResource,
  StreamType,
  NoSubscriberBehavior,
  AudioPlayerStatus
} = require('@discordjs/voice');
const ffmpegPath = require('@ffmpeg-installer/ffmpeg').path;
const ffmpeg = require('fluent-ffmpeg');

ffmpeg.setFfmpegPath(ffmpegPath);

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildVoiceStates
  ]
});

const RADIO_URL = 'https://stream10.vestaradio.com/NRadio';

let player;
let currentConnection;

function createRadioStream() {
  return ffmpeg(RADIO_URL)
    .audioCodec('libopus')
    .format('ogg')
    .outputOptions('-frame_duration', '20')
    .on('error', (err) => {
      console.error('Erreur FFmpeg :', err.message);
    })
    .pipe();
}

function startRadio(voiceChannel) {
  currentConnection = joinVoiceChannel({
    channelId: voiceChannel.id,
    guildId: voiceChannel.guild.id,
    adapterCreator: voiceChannel.guild.voiceAdapterCreator
  });

  if (!player) {
    player = createAudioPlayer({
      behaviors: {
        noSubscriber: NoSubscriberBehavior.Play
      }
    });

    player.on('error', (err) => {
      console.error('Erreur lecteur audio :', err);
    });

    player.on(AudioPlayerStatus.Idle, () => {
      const resource = createAudioResource(createRadioStream(), {
        inputType: StreamType.OggOpus
      });
      player.play(resource);
    });
  }

  const resource = createAudioResource(createRadioStream(), {
    inputType: StreamType.OggOpus
  });

  player.play(resource);
  currentConnection.subscribe(player);
}

client.once('ready', () => {
  console.log(`Connecté en tant que ${client.user.tag} !`);
});

client.on('messageCreate', async (message) => {
  if (message.author.bot || !message.guild) return;

  if (message.content === '!ping') {
    return message.reply('Pong !');
  }

  if (message.content === '!radio') {
    const voiceChannel = message.member?.voice?.channel;
    if (!voiceChannel) {
      return message.reply('Rejoins d’abord un salon vocal, puis tape `!radio` !');
    }

    try {
      startRadio(voiceChannel);
      return message.reply(`Lecture de **NRadio** lancée dans **${voiceChannel.name}** !`);
    } catch (error) {
      console.error(error);
      return message.reply('Impossible de lancer la radio pour le moment.');
    }
  }

  if (message.content === '!stop') {
    if (player) {
      player.stop();
    }
    if (currentConnection) {
      currentConnection.destroy();
      currentConnection = null;
    }
    return message.reply('Radio arrêtée.');
  }
});

client.login(process.env.DISCORD_TOKEN);
