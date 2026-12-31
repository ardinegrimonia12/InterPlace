<script setup>
import { ref, onMounted } from 'vue';
import {
  IonApp,
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButton,
  IonInput,
  IonTextarea,
  IonCard,
  IonCardContent,
  IonItem,
  IonLabel
} from '@ionic/vue';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Geolocation } from '@capacitor/geolocation';
import { native, initDB, loadDocs, saveDoc } from './storage';

const logged = ref(localStorage.getItem('interplace_login') === 'true');
const username = ref(''),
  password = ref(''),
  note = ref(''),
  photo = ref(''),
  position = ref(null),
  docs = ref([]),
  message = ref(''),
  busy = ref(false);

const browserDemo = () => {
  message.value =
    'Mode browser: data tersimpan di localStorage. Kamera dan GPS bergantung izin serta konteks aman browser.';
};

onMounted(async () => {
  try {
    await initDB();
    docs.value = await loadDocs();
  } catch (e) {
    message.value = 'Database gagal: ' + e.message;
  }
});

function login() {
  if (!username.value.trim() || !password.value) {
    message.value = 'Isi username dan password.';
    return;
  }
  localStorage.setItem('interplace_login', 'true');
  logged.value = true;
  message.value = '';
}

function logout() {
  localStorage.removeItem('interplace_login');
  logged.value = false;
  password.value = '';
}

async function takePhoto() {
  try {
    const p = await Camera.getPhoto({
      quality: 50,
      allowEditing: false,
      resultType: CameraResultType.DataUrl,
      source: CameraSource.Prompt
    });
    photo.value = p.dataUrl;
    message.value = 'Foto berhasil diambil.';
  } catch (e) {
    message.value = 'Kamera dibatalkan atau gagal: ' + e.message;
  }
}

async function getLocation() {
  try {
    const p = await Geolocation.getCurrentPosition({
      enableHighAccuracy: true,
      timeout: 15000
    });
    position.value = {
      lat: p.coords.latitude,
      lng: p.coords.longitude
    };
    message.value = 'Lokasi berhasil diperoleh.';
  } catch (e) {
    message.value = 'Lokasi gagal: ' + e.message;
  }
}

async function save() {
  if (!note.value.trim() || !photo.value || !position.value) {
    message.value =
      'Isi catatan, ambil foto dan dapatkan lokasi terlebih dahulu.';
    return;
  }
  busy.value = true;
  try {
    await saveDoc({
      id: Date.now().toString(),
      note: note.value,
      photo: photo.value,
      ...position.value,
      created: new Date().toISOString()
    });
    docs.value = await loadDocs();
    note.value = '';
    photo.value = '';
    position.value = null;
    message.value = 'Dokumentasi berhasil disimpan.';
  } catch (e) {
    message.value = 'Gagal menyimpan: ' + e.message;
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <ion-app>
    <ion-page>
      <ion-header>
        <ion-toolbar color="primary">
          <ion-title>📍 InterPlace</ion-title>
        </ion-toolbar>
      </ion-header>

      <ion-content class="ion-padding">
        <div v-if="!logged" class="login">
          <h2>Selamat datang</h2>
          <p>Masuk ke aplikasi dokumentasi lokasi</p>
          <ion-input
            v-model="username"
            label="Username"
            label-placement="stacked"
            placeholder="Masukkan username"
            fill="outline"
          />
          <ion-input
            v-model="password"
            type="password"
            label="Password"
            label-placement="stacked"
            placeholder="Masukkan password"
            fill="outline"
          />
          <ion-button expand="block" @click="login">Login</ion-button>
          <small>Demo: username dan password bebas, wajib diisi.</small>
        </div>

        <template v-else>
          <h2>Dashboard</h2>
          <ion-card>
            <ion-card-content>
              <ion-button expand="block" @click="takePhoto">
                📷 Ambil Foto
              </ion-button>
              <img v-if="photo" :src="photo" alt="Foto dokumentasi" />
              <ion-button
                expand="block"
                color="secondary"
                @click="getLocation"
              >
                📍 Lokasi (GPS)
              </ion-button>
              <p v-if="position">
                {{ position.lat.toFixed(6) }}, {{ position.lng.toFixed(6) }}
              </p>
              <ion-textarea
                v-model="note"
                label="Catatan"
                label-placement="stacked"
                placeholder="Nama lokasi / keterangan"
                fill="outline"
              />
              <ion-button expand="block" :disabled="busy" @click="save">
                💾 Simpan Data
              </ion-button>
            </ion-card-content>
          </ion-card>

          <h3>Data Dokumentasi ({{ docs.length }})</h3>
          <ion-item v-for="d in docs" :key="d.id">
            <ion-label>
              <h2>{{ d.note }}</h2>
              <p>{{ d.lat }}, {{ d.lng }}</p>
              <p>{{ new Date(d.created).toLocaleString('id-ID') }}</p>
              <img :src="d.photo" alt="Dokumentasi" />
            </ion-label>
          </ion-item>
          <ion-button
            expand="block"
            fill="outline"
            color="medium"
            @click="logout"
          >
            Logout
          </ion-button>
        </template>

        <p v-if="message" class="message">{{ message }}</p>
      </ion-content>
    </ion-page>
  </ion-app>
</template>
