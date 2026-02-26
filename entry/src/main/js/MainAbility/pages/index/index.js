import router from '@ohos.router';
import app from '@system.app';
import vibrator from '@system.vibrator';
import storage from '@system.storage';
import brightness from '@system.brightness';

const DEFAULT_WORK_TIME = 25;
const DEFAULT_REST_TIME = 5;
const VIBRATE_DURATION = 10000;
const STORAGE_KEY_WORK = 'pomodoro_work_time';
const STORAGE_KEY_REST = 'pomodoro_rest_time';

export default {
    data: {
        mode: 'work',
        status: 'idle',
        workTime: DEFAULT_WORK_TIME,
        restTime: DEFAULT_REST_TIME,
        remainingSeconds: DEFAULT_WORK_TIME * 60,
        displayTime: '25:00',
        modeText: '工作',
        statusText: '点击开始',
        showHint: true,
        hintText: '上滑进入设置',
        timerColor: '#FF6B6B',
        isVibrating: false,
        timer: null,
        vibrationTimer: null,
        vibrationInterval: null,
        screenOnTimer: null,
        showAddMinute: false,
        timerScale: 1,
        nextModeText: '休息',
        nextDisplayTime: '05:00',
        showVibrating: false
    },

    onInit() {
        this.loadSettings();
        this.keepScreenOn();
    },

    onShow() {
        this.keepScreenOn();
        this.startScreenOnRefresh();
    },

    onHide() {
        this.releaseScreenOn();
        this.stopScreenOnRefresh();
    },

    startScreenOnRefresh() {
        var self = this;
        this.stopScreenOnRefresh();
        this.screenOnTimer = setInterval(function() {
            self.keepScreenOn();
        }, 4 * 60 * 1000);
    },

    stopScreenOnRefresh() {
        if (this.screenOnTimer) {
            clearInterval(this.screenOnTimer);
            this.screenOnTimer = null;
        }
    },

    keepScreenOn() {
        try {
            brightness.setKeepScreenOn({
                keepScreenOn: true,
                success: function() {
                    console.log('keepScreenOn success');
                },
                fail: function(data, code) {
                    console.log('keepScreenOn failed: ' + code);
                }
            });
        } catch (e) {
            console.log('keepScreenOn error: ' + e);
        }
    },

    releaseScreenOn() {
        try {
            brightness.setKeepScreenOn({
                keepScreenOn: false,
                success: function() {
                    console.log('releaseScreenOn success');
                }
            });
        } catch (e) {
            console.log('releaseScreenOn error: ' + e);
        }
    },

    loadSettings() {
        var self = this;
        storage.get({
            key: STORAGE_KEY_WORK,
            success: function(data) {
                if (data && parseInt(data) > 0) {
                    self.workTime = parseInt(data);
                    if (self.mode === 'work' && self.status === 'idle') {
                        self.remainingSeconds = self.workTime * 60;
                    }
                }
            },
            complete: function() {
                storage.get({
                    key: STORAGE_KEY_REST,
                    success: function(data) {
                        if (data && parseInt(data) > 0) {
                            self.restTime = parseInt(data);
                            if (self.mode === 'rest' && self.status === 'idle') {
                                self.remainingSeconds = self.restTime * 60;
                            }
                        }
                    },
                    complete: function() {
                        self.updateDisplay();
                    }
                });
            }
        });
    },

    onDestroy() {
        this.stopTimer();
        this.stopVibration();
        this.stopScreenOnRefresh();
        this.releaseScreenOn();
    },

    updateDisplay() {
        var minutes = Math.floor(this.remainingSeconds / 60);
        var seconds = this.remainingSeconds % 60;
        this.displayTime = this.formatTime(minutes, seconds);

        if (this.mode === 'work') {
            this.modeText = '工作';
            if (this.status === 'running') {
                this.timerColor = '#FF6B6B';
            } else {
                this.timerColor = '#994444';
            }
        } else {
            this.modeText = '休息';
            if (this.status === 'running') {
                this.timerColor = '#4ECDC4';
            } else {
                this.timerColor = '#2A7A74';
            }
        }

        if (this.isVibrating) {
            this.timerColor = '#FFE66D';
            this.statusText = '点击停止';
        } else if (this.status === 'running') {
            this.statusText = '点击暂停';
        } else if (this.status === 'paused') {
            this.statusText = '点击继续';
        } else {
            this.statusText = '点击开始';
        }
    },

    formatTime(minutes, seconds) {
        var m = minutes < 10 ? '0' + minutes : '' + minutes;
        var s = seconds < 10 ? '0' + seconds : '' + seconds;
        return m + ':' + s;
    },

    handleTap() {
        if (this.isVibrating) {
            this.stopVibrationAndSwitch();
            return;
        }

        if (this.status === 'running') {
            this.pauseTimer();
        } else {
            this.startTimer();
        }
    },

    handleSwipe(e) {
        if (e.direction === 'left') {
            this.skipMode();
        } else if (e.direction === 'right') {
            this.showHint = false;
            app.terminate();
        } else if (e.direction === 'down') {
            if (this.status === 'running') {
                this.addOneMinute();
            }
        } else if (e.direction === 'up') {
            if (!this.isVibrating && this.status !== 'running') {
                this.goToSettings();
            }
        }
    },

    startTimer() {
        if (this.status === 'idle' || this.status === 'paused') {
            this.status = 'running';
            this.showHint = false;
            this.startCountdown();
        }
    },

    pauseTimer() {
        this.status = 'paused';
        this.stopTimer();
        this.updateDisplay();
    },

    stopTimer() {
        if (this.timer) {
            clearInterval(this.timer);
            this.timer = null;
        }
    },

    onTimerComplete() {
        this.stopTimer();
        this.startVibration();
    },

    startVibration() {
        var self = this;
        this.isVibrating = true;
        this.status = 'vibrating';
        this.showVibrating = true;
        
        if (this.mode === 'work') {
            this.nextModeText = '休息';
            this.nextDisplayTime = this.formatTime(this.restTime, 0);
        } else {
            this.nextModeText = '工作';
            this.nextDisplayTime = this.formatTime(this.workTime, 0);
        }
        
        this.updateDisplay();

        this.doVibrate();
        this.vibrationInterval = setInterval(function() {
            if (self.isVibrating) {
                self.doVibrate();
            }
        }, 500);

        this.vibrationTimer = setTimeout(function() {
            self.stopVibrationAndSwitch();
        }, VIBRATE_DURATION);
    },

    doVibrate() {
        try {
            vibrator.vibrate({
                success: function() {
                    console.log('vibration started');
                },
                fail: function(data, code) {
                    console.log('vibration failed: ' + code);
                }
            });
        } catch (e) {
            console.log('vibration error: ' + e);
        }
    },

    stopVibration() {
        if (this.vibrationTimer) {
            clearTimeout(this.vibrationTimer);
            this.vibrationTimer = null;
        }
        if (this.vibrationInterval) {
            clearInterval(this.vibrationInterval);
            this.vibrationInterval = null;
        }
        try {
            vibrator.cancel();
        } catch (e) {
            console.log('stop vibration error: ' + e);
        }
    },

    stopVibrationAndSwitch() {
        this.stopVibration();
        this.isVibrating = false;
        this.showVibrating = false;
        this.switchMode();
        this.status = 'running';
        this.showHint = false;
        this.startCountdown();
    },

    startCountdown() {
        if (this.timer) {
            clearInterval(this.timer);
            this.timer = null;
        }
        var self = this;
        this.updateDisplay();
        this.timer = setInterval(function() {
            if (self.remainingSeconds > 0) {
                self.remainingSeconds--;
                self.updateDisplay();
            } else {
                self.onTimerComplete();
            }
        }, 1000);
    },

    switchMode() {
        if (this.mode === 'work') {
            this.mode = 'rest';
            this.remainingSeconds = this.restTime * 60;
        } else {
            this.mode = 'work';
            this.remainingSeconds = this.workTime * 60;
        }
        this.status = 'idle';
        this.updateDisplay();
    },

    skipMode() {
        this.stopTimer();
        this.stopVibration();
        this.isVibrating = false;
        this.showVibrating = false;
        this.switchMode();
        this.status = 'running';
        this.showHint = false;
        this.startCountdown();
    },

    addOneMinute() {
        var self = this;
        this.remainingSeconds += 60;
        
        this.showAddMinute = true;
        this.timerScale = 1.15;
        
        setTimeout(function() {
            self.timerScale = 0.95;
        }, 100);
        
        setTimeout(function() {
            self.timerScale = 1.05;
        }, 200);
        
        setTimeout(function() {
            self.timerScale = 1;
            self.showAddMinute = false;
        }, 350);
        
        this.updateDisplay();
    },

    goToSettings() {
        router.replaceUrl({
            uri: 'pages/settings/settings'
        });
    }
};
