## ⚠️DISCLAIMER - VIBECODE WARNING⚠️

I have zero programming experience. I only have basic system administration / helpdesk / tool support skills. This code was created by DeepSeek with my prompts. I merely tested it and suggested improvements. 

# yandexmusicplaylists
Script for User JS/CSS Chrome extension, allowing the user to automatically add an album to a yandex.music playlist preserving the track order. It doesn't use any APIs, just emulates your clicks. Tested with the 1440p screen resolution.

Compatible with userscript managers such as Tampermonkey and User JavaScript and CSS.

# Requirements

- yandex.music account (not sure about the free one, I have a premium account)
- User JavaScript and CSS Chrome Extension - https://chromewebstore.google.com/detail/user-javascript-and-css/nbhcbdghjpllgmfilhnhkllmkecfmpld?hl=ru

# Setup guide

1) install the Extension according to the guide provided on the webstore
2) create a new script and paste the contents of the yandexmusicplaylists.js file into its body
3) in the URL pattern field on the upper part of the screen, add "https://music.yandex.ru/*"
4) create a playlist on yandex.music and give it a short simple name like P01
5) open an album on the yandex.music website and type the name of the playlist in the appearing window (upper right corner)
6) click "Добавить" and wait for it to finish.
