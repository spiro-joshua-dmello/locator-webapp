use serde::de::DeserializeOwned;
use tauri::{
  plugin::{PluginApi, PluginHandle},
  AppHandle, Runtime,
};

use crate::models::*;

#[cfg(target_os = "ios")]
tauri::ios_plugin_binding!(init_plugin_utils);

// initializes the Kotlin or Swift plugin classes
pub fn init<R: Runtime, C: DeserializeOwned>(
  _app: &AppHandle<R>,
  api: PluginApi<R, C>,
) -> crate::Result<Utils<R>> {
  #[cfg(target_os = "android")]
  let handle = api.register_android_plugin("com.spiro.android.plugin.utils", "UtilsPlugin")?;
  #[cfg(target_os = "ios")]
  let handle = api.register_ios_plugin(init_plugin_utils)?;
  Ok(Utils(handle))
}

/// Access to the utils APIs.
pub struct Utils<R: Runtime>(PluginHandle<R>);

impl<R: Runtime> Utils<R> {
  pub fn navigate(&self, payload: NavigateRequest) -> crate::Result<NavigateResponse> {
    self
      .0
      .run_mobile_plugin("navigate", payload)
      .map_err(Into::into)
  }
}
