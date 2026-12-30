import { gunzipSync } from 'node:zlib'
export default process.env.GIFT_DATA
  ? JSON.parse(gunzipSync(Buffer.from(process.env.GIFT_DATA,'base64')).toString())
  : null
