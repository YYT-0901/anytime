import router from '@ohos.router';
import storage from '@system.storage';
import brightness from '@system.brightness';

const DEFAULT_WORK_TIME = 25;
const DEFAULT_REST_TIME = 5;
const STORAGE_KEY_WORK = 'pomodoro_work_time';
const STORAGE_KEY_REST = 'pomodoro_rest_time';

export default {
    data: {
        workTime: DEFAULT_WORK_TIME,
        restTime: DEFAULT_REST_TIME,
        workIndex: 24,
        restIndex: 4,
        workTimeText: '25分钟',
        restTimeText: '5分钟',
        screenOnTimer: null,
        timeRange: ['1分钟', '2分钟', '3分钟', '4分钟', '5分钟', '6分钟', '7分钟', '8分钟', '9分钟', '10分钟', 
                    '11分钟', '12分钟', '13分钟', '14分钟', '15分钟', '16分钟', '17分钟', '18分钟', '19分钟', '20分钟',
                    '21分钟', '22分钟', '23分钟', '24分钟', '25分钟', '26分钟', '27分钟', '28分钟', '29分钟', '30分钟',
                    '31分钟', '32分钟', '33分钟', '34分钟', '35分钟', '36分钟', '37分钟', '38分钟', '39分钟', '40分钟',
                    '41分钟', '42分钟', '43分钟', '44分钟', '45分钟', '46分钟', '47分钟', '48分钟', '49分钟', '50分钟',
                    '51分钟', '52分钟', '53分钟', '54分钟', '55分钟', '56分钟', '57分钟', '58分钟', '59分钟', '60分钟']
    },

    onInit() {
        this.loadSettings();
        this.keepScreenOn();
        this.startScreenOnRefresh();
    },

    onDestroy() {
        this.stopScreenOnRefresh();
        this.releaseScreenOn();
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
                    console.log('settings keepScreenOn success');
                }
            });
        } catch (e) {
            console.log('settings keepScreenOn error: ' + e);
        }
    },

    releaseScreenOn() {
        try {
            brightness.setKeepScreenOn({
                keepScreenOn: false
            });
        } catch (e) {
            console.log('settings releaseScreenOn error: ' + e);
        }
    },

    loadSettings() {
        var self = this;
        storage.get({
            key: STORAGE_KEY_WORK,
            success: function(data) {
                if (data && parseInt(data) > 0) {
                    var val = parseInt(data);
                    self.workTime = val;
                    self.workIndex = val - 1;
                    self.workTimeText = val + '分钟';
                }
            }
        });
        storage.get({
            key: STORAGE_KEY_REST,
            success: function(data) {
                if (data && parseInt(data) > 0) {
                    var val = parseInt(data);
                    self.restTime = val;
                    self.restIndex = val - 1;
                    self.restTimeText = val + '分钟';
                }
            }
        });
    },

    handleSwipe(e) {
        if (e.direction === 'right') {
            router.replaceUrl({
                uri: 'pages/index/index'
            });
        }
    },

    changeWork(e) {
        this.workIndex = e.newSelected;
        this.workTime = e.newSelected + 1;
        this.workTimeText = e.newValue;
    },

    changeRest(e) {
        this.restIndex = e.newSelected;
        this.restTime = e.newSelected + 1;
        this.restTimeText = e.newValue;
    },

    saveAndBack() {
        var self = this;
        storage.set({
            key: STORAGE_KEY_WORK,
            value: String(this.workTime),
            success: function() {
                storage.set({
                    key: STORAGE_KEY_REST,
                    value: String(self.restTime),
                    success: function() {
                        router.replaceUrl({
                            uri: 'pages/index/index'
                        });
                    }
                });
            }
        });
    }
};
