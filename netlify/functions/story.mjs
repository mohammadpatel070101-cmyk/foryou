import {getStore} from '@netlify/blobs'
import {handle} from '../../api.mjs'
export default req=>handle(req,getStore({name:'moonlit-post',consistency:'strong'}))
export const config={path:['/api/settings','/api/state','/api/save','/api/export','/api/logout']}
