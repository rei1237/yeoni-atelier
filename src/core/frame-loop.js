// [이식] rei1237/killerflowerpig @1e33016 기반. 전경에서 프레임 호출이 밀리면 진행 중인 카페만 타이머로 갱신한다.
// 숨김/BFCache 상태에서는 프레임 작업을 하지 않고, 복귀 시 시계를 리셋해 다른 앱에 있던 시간을 시뮬레이션하지 않는다.
// Own exactly one animation request. Hidden/BFCache pages do no frame work;
// resuming resets the clock instead of simulating time spent in another app.
export function createFrameLoop({ frame, reset, onSuspend, onResume, liveFallback, host = window, page = document }) {
    let started = false, suspended = !!page.hidden, request = null, timer = null, lastRun = -Infinity;
    const clock=()=>host.performance.now();
    // rAF는 하나만 유지한다. 정상 프레임마다 타이머를 생성하지 않는다.
    const arm=()=>{
        if(timer!==null||!liveFallback||!started||suspended||page.hidden||!liveFallback())return;
        timer=host.setTimeout(function cafeFrameWatch(){
            timer=null;
            if(!started||suspended||page.hidden||!liveFallback())return;
            const now=clock();
            if(now-lastRun>=80){lastRun=now;frame(now);}
            arm();
        },80);
    };
    const schedule = () => {
        if (started && !suspended && request === null) request = host.requestAnimationFrame(tick);
    };
    const tick = now => {
        request = null;
        if (!started || suspended) return;
        // 타이머 바로 뒤에 도착한 같은 시각의 rAF는 이중으로 틱하지 않는다.
        if(now>lastRun){lastRun=now;frame(now);}
        schedule();
        arm();
    };
    const suspend = () => {
        if(timer!==null){host.clearTimeout(timer);timer=null;}
        lastRun=-Infinity;
        if (request !== null) host.cancelAnimationFrame(request);
        request = null;
        if (!suspended) { suspended = true; onSuspend?.(); }
        reset();
    };
    const resume = () => {
        if (page.hidden) return;
        const wasSuspended = suspended;
        suspended = false;
        reset();
        if (wasSuspended) onResume?.();
        schedule();
    };
    page.addEventListener('visibilitychange', () => page.hidden ? suspend() : resume());
    host.addEventListener('pagehide', suspend);
    host.addEventListener('pageshow', resume);
    return { start() { started = true; reset(); schedule(); }, suspend, resume };
}
