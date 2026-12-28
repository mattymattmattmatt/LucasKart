package au.longbaygames.lucaskart;

import android.app.Activity;
import android.hardware.input.InputManager;
import android.os.Bundle;
import android.view.InputDevice;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/** Offline Android TV host. No Internet permission or JavaScript interface. */
public final class KartActivity extends Activity implements InputManager.InputDeviceListener {
    private WebView game;
    private InputManager inputs;
    private static final class Pad {
        int id = -1, keys, hat;
        float steer, vertical, throttle, brake;
        void reset() {
            keys = hat = 0;
            steer = vertical = throttle = brake = 0;
        }
    }
    // Never fold gamepad button masks together. The remote can navigate
    // menus, but does not occupy a seat or unlock multiplayer.
    private final Pad[] pads = {new Pad(), new Pad()};
    private final Pad remote = new Pad();
    private boolean ready;
    private static final String URL = "file:///android_asset/LucasKart.html";

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        inputs = (InputManager)getSystemService(INPUT_SERVICE);
        game = new WebView(this);
        game.setBackgroundColor(0xff101c37);
        setContentView(game);
        WebSettings s = game.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowContentAccess(false);
        s.setAllowFileAccess(false); // Built-in assets are still accessible.
        s.setBlockNetworkLoads(true);
        game.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView v, String url) {
                return !URL.equals(url);
            }
            @Override public void onPageFinished(WebView v, String url) {
                ready = URL.equals(url);
                refreshPads();
            }
        });
        game.requestFocus();
        game.loadUrl(URL);
    }

    @Override public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if(focused) getWindow().getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION |
            View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
        else clearPad();
    }

    private boolean isController(InputDevice d) {
        if(d==null || d.isVirtual()) return false;
        boolean stick = d.supportsSource(InputDevice.SOURCE_JOYSTICK)
            && d.getMotionRange(MotionEvent.AXIS_X)!=null
            && d.getMotionRange(MotionEvent.AXIS_Y)!=null;
        if(stick) return true;
        if(!d.supportsSource(InputDevice.SOURCE_GAMEPAD)) return false;
        boolean[] buttons = d.hasKeys(KeyEvent.KEYCODE_BUTTON_A,KeyEvent.KEYCODE_BUTTON_B);
        return buttons[0] && buttons[1];
    }
    private Pad controller(int id) {
        if(id>=0) for(Pad p : pads) if(p.id==id) return p;
        return null;
    }
    private void refreshPads() {
        // Keep the other seat stable if a gamepad loses its Bluetooth link.
        for(Pad p : pads) if(p.id>=0 && !isController(inputs.getInputDevice(p.id))) {
            p.reset();
            p.id = -1;
        }
        for(int id : inputs.getInputDeviceIds()) {
            if(id<0 || controller(id)!=null || !isController(inputs.getInputDevice(id))) continue;
            for(Pad p : pads) if(p.id<0) {
                p.id = id;
                break;
            }
        }
        if(!ready) return;
        game.evaluateJavascript("if(typeof padsChanged==='function')padsChanged("+
            pads[0].id+","+pads[1].id+")",null);
        for(Pad p : pads) if(p.id>=0) send(p);
    }
    private void send(Pad p) {
        if(!ready) return;
        game.evaluateJavascript("if(typeof padEvent==='function')padEvent("+p.id+","+
            (p.keys|p.hat)+","+p.steer+","+p.vertical+","+p.throttle+","+p.brake+")", null);
    }
    private void clearPad() {
        for(Pad p : pads) p.reset();
        remote.reset();
        if(ready) game.evaluateJavascript("if(typeof padReset==='function')padReset()",null);
    }
    private int button(int code) {
        switch(code) {
            case KeyEvent.KEYCODE_BUTTON_A: case KeyEvent.KEYCODE_ENTER:
            case KeyEvent.KEYCODE_DPAD_CENTER: return 0;
            case KeyEvent.KEYCODE_BUTTON_B: return 1;
            case KeyEvent.KEYCODE_BUTTON_X: return 2;
            case KeyEvent.KEYCODE_BUTTON_Y: return 3;
            case KeyEvent.KEYCODE_BUTTON_L1: return 4;
            case KeyEvent.KEYCODE_BUTTON_R1: return 5;
            case KeyEvent.KEYCODE_BUTTON_L2: return 6;
            case KeyEvent.KEYCODE_BUTTON_R2: return 7;
            case KeyEvent.KEYCODE_BUTTON_START: case KeyEvent.KEYCODE_MENU: return 9;
            case KeyEvent.KEYCODE_DPAD_UP: return 12;
            case KeyEvent.KEYCODE_DPAD_DOWN: return 13;
            case KeyEvent.KEYCODE_DPAD_LEFT: return 14;
            case KeyEvent.KEYCODE_DPAD_RIGHT: return 15;
            default: return -1;
        }
    }
    @Override public boolean dispatchKeyEvent(KeyEvent event) {
        int bit = button(event.getKeyCode());
        if(bit < 0) return super.dispatchKeyEvent(event);
        Pad p = controller(event.getDeviceId());
        if(p==null && isController(event.getDevice())) {
            refreshPads();
            p = controller(event.getDeviceId());
            if(p==null) return true; // Ignore a third controller.
        }
        if(p==null) p=remote;
        if(event.getRepeatCount()>0 && event.getAction()==KeyEvent.ACTION_DOWN) return true;
        if(event.getAction()==KeyEvent.ACTION_DOWN)p.keys |= 1<<bit;
        else p.keys &= ~(1<<bit);
        send(p);
        return true;
    }
    private float axis(MotionEvent e,int axis) {
        float v=e.getAxisValue(axis);
        return Math.round(Math.min(1,Math.max(-1,v))*128)/128f;
    }
    @Override public boolean dispatchGenericMotionEvent(MotionEvent event) {
        if(!event.isFromSource(InputDevice.SOURCE_JOYSTICK) ||
                event.getAction()!=MotionEvent.ACTION_MOVE)
            return super.dispatchGenericMotionEvent(event);
        Pad p = controller(event.getDeviceId());
        if(p==null) return super.dispatchGenericMotionEvent(event);
        float x=axis(event,MotionEvent.AXIS_X), y=axis(event,MotionEvent.AXIS_Y);
        float hx=axis(event,MotionEvent.AXIS_HAT_X),hy=axis(event,MotionEvent.AXIS_HAT_Y);
        int h=(hx<-.5?1<<14:hx>.5?1<<15:0)|(hy<-.5?1<<12:hy>.5?1<<13:0);
        float r=Math.max(axis(event,MotionEvent.AXIS_RTRIGGER),axis(event,MotionEvent.AXIS_GAS));
        float l=Math.max(axis(event,MotionEvent.AXIS_LTRIGGER),axis(event,MotionEvent.AXIS_BRAKE));
        if(p.steer!=x || p.vertical!=y || p.hat!=h || p.throttle!=r || p.brake!=l) {
            p.steer=x;p.vertical=y;p.hat=h;p.throttle=r;p.brake=l;
            send(p);
        }
        return true;
    }
    @Override public void onBackPressed(){
        if(!ready){finish();return;}
        game.evaluateJavascript("(function(){if(typeof padBack!=='function'||(state==='home'&&!transfer.open))return true;padBack();return false})()",
            new android.webkit.ValueCallback<String>() {public void onReceiveValue(String result){if("true".equals(result))finish();}});
    }
    @Override protected void onResume(){
        super.onResume();game.onResume();
        inputs.registerInputDeviceListener(this,null);
        refreshPads();
    }
    @Override protected void onPause(){
        inputs.unregisterInputDeviceListener(this);
        clearPad();game.onPause();super.onPause();
    }
    @Override protected void onDestroy(){
        ready=false;game.destroy();super.onDestroy();
    }
    @Override public void onInputDeviceRemoved(int id){refreshPads();}
    @Override public void onInputDeviceAdded(int id){refreshPads();}
    @Override public void onInputDeviceChanged(int id){refreshPads();}
}
