use tauri::{AppHandle, command, Runtime};

use crate::models::*;
use crate::Result;
use crate::UtilsExt;

#[command]
pub(crate) async fn navigate<R: Runtime>(
    app: AppHandle<R>,
    payload: NavigateRequest,
) -> Result<NavigateResponse> {
    app.utils().navigate(payload)
}
