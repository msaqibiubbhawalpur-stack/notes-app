import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

const firebaseConfig = {
  apiKey: 'AIzaSyBzm7JXm6Gtuqcqq2PbSsMiXwPWmsrF1jo',
  authDomain: 'notes-app-dfcb6.firebaseapp.com',
  projectId: 'notes-app-dfcb6',
  storageBucket: 'notes-app-dfcb6.firebasestorage.app',
  messagingSenderId: '637768511242',
  appId: '1:637768511242:web:ec3ea9ba6a3ec2447cd4f3',
}

export const app = initializeApp(firebaseConfig)
export const auth = getAuth(app)
export const db = getFirestore(app)
