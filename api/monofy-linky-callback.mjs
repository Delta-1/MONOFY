import handler from './monofy-account.mjs';
export default (req,res)=>{req.query={action:'callback'};return handler(req,res);};
