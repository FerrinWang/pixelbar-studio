// Translate only known engine conditions; keep unknown details visible, never mask errors.
export function explainError(value){
 const text=typeof value==='string'?value:String(value??'');
 if(text==='PixelBar is not connected.')return '未检测到 PixelBar，请检查 USB 连接。';
 if(text==='PixelBar is in use by another application.')return '设备正被其他程序占用，请先正常退出 TempoHub 后重试。';
 if(text==='macOS denied HID access to PixelBar.')return 'macOS 未允许访问设备，请检查连接与设备访问权限。';
 if(text==='PixelBar response timed out.')return '设备响应超时，请保持 USB 连接，稍后重试。';
 return text;
}
