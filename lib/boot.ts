export const THEME_KEY = 'beaver-keyboard-theme';
export const LEVEL_KEY = 'beaver-keyboard-level';

/**
 * Runs in <head> before anything paints, so a returning visitor never sees the
 * wrong theme or level flash by.
 */
export const BOOT_SCRIPT = `(function(){var d=document.documentElement;try{
var t=localStorage.getItem('${THEME_KEY}'),l=localStorage.getItem('${LEVEL_KEY}');
if(t!=='light'&&t!=='dark')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
d.classList.toggle('dark',t==='dark');
d.dataset.level=/^(basic|intermediate|expert)$/.test(l)?l:'basic';
}catch(e){d.dataset.level='basic'}})()`;
