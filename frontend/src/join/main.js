// The phone page of a classroom lesson (specs/017 research R8): a separate, light entry without the
// router, Pinia or the course editor of the CMS.
import { createApp } from 'vue'
import JoinApp from './JoinApp.vue'
import './join.css'

createApp(JoinApp).mount('#join')
