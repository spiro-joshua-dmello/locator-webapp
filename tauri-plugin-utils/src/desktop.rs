use serde::de::DeserializeOwned;
use tauri::{plugin::PluginApi, AppHandle, Runtime};

use crate::models::*;

pub fn init<R: Runtime, C: DeserializeOwned>(
  app: &AppHandle<R>,
  _api: PluginApi<R, C>,
) -> crate::Result<Utils<R>> {
  Ok(Utils(app.clone()))
}

/// Access to the utils APIs.
pub struct Utils<R: Runtime>(AppHandle<R>);

impl<R: Runtime> Utils<R> {
  pub fn navigate(&self, _payload: NavigateRequest) -> crate::Result<NavigateResponse> {
    Ok(NavigateResponse {})
  }
}
