const { RtcTokenBuilder, RtcRole } = require('agora-token');

exports.generateToken = (req, res) => {
  try {
    const { roomId, userId } = req.body;
    if (!roomId || !userId) return res.status(400).json({ error: 'roomId and userId are required' });

    const appID = process.env.AGORA_APP_ID;
    const appCertificate = process.env.AGORA_APP_CERTIFICATE;

    if (!appID || !appCertificate) {
      return res.status(500).json({ error: 'Agora credentials not configured' });
    }

    const expirationInSeconds = 3600; // 1 hour
    const currentTimestamp = Math.floor(Date.now() / 1000);
    const privilegeExpiredTs = currentTimestamp + expirationInSeconds;

    // Derive a stable numeric uid from the userId string
    const uid = Math.abs(
      userId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) % 100000
    );

    const token = RtcTokenBuilder.buildTokenWithUid(
      appID,
      appCertificate,
      roomId,
      uid,
      RtcRole.PUBLISHER,
      privilegeExpiredTs,
      privilegeExpiredTs
    );

    res.json({ token, uid });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
