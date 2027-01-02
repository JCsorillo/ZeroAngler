import json, math, time, pathlib, sys
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).parent.parent
now = int(time.time()); start = (now + 28800)//86400*86400 - 28800 - 7*86400
def fixture(url):
    if 'marine-api' in url:
        t = [start+i*3600 for i in range(15*24)]
        return {"latitude":10.66,"longitude":122.6,"hourly":{"time":t,"sea_level_height_msl":[round(.8*math.cos(2*math.pi*i/12.42)+.25*math.cos(2*math.pi*i/23.9),3) for i in range(len(t))],"wave_height":[.3]*len(t)}}
    if 'geocoding' in url: return {"results":[{"name":"Carles","admin2":"Iloilo","country":"Philippines","latitude":11.57,"longitude":123.13}]}
    t = [start+i*3600 for i in range(14*24)]; n=len(t)
    return {"timezone":"Asia/Manila","hourly":{"time":t,"temperature_2m":[27+3*math.sin(i/4) for i in range(n)],"precipitation_probability":[20]*n,"weather_code":[2]*n,"wind_speed_10m":[12]*n,"wind_direction_10m":[45]*n,"wind_gusts_10m":[22]*n}}
errors = []; failed_requests = []
# Verify skeleton structure against the live forecast source, independent of network timing.
app_source = (root/'src/app.js').read_text()
style_source = (root/'src/styles.css').read_text()
skel_start = app_source.index('function forecastSkeleton()')
skel_end = app_source.index('function tripsSkeleton()', skel_start)
forecast_skeleton = app_source[skel_start:skel_end]
ordered_sections = [
    'class="sk-note"', 'class="sk-days"', 'skeletonCard("Fishing outlook"',
    'skeletonCard("Tide"', 'skeletonCard("What to tie on"',
    'skeletonCard("Activity by hour"', 'skeletonCard("Fishing spot map"',
    'skeletonCard("Hourly weather"', 'skeletonCard("Next days"',
    ' + emergency;' 
]
assert 'const note = ' in forecast_skeleton and 'const emergency = ' in forecast_skeleton, 'Note and emergency loading placeholders must both exist'
return_markup = forecast_skeleton[forecast_skeleton.index('return note +'):]
return_order = [
    return_markup.index('return note +'), return_markup.index('class="sk-days"'),
    return_markup.index('const warning ='), return_markup.index('skeletonCard("Fishing outlook"'), return_markup.index('skeletonCard("Tide"'),
    return_markup.index('skeletonCard("What to tie on"'), return_markup.index('skeletonCard("Activity by hour"'),
    return_markup.index('skeletonCard("Fishing spot map"'), return_markup.index('skeletonCard("Hourly weather"'),
    return_markup.index('skeletonCard("Next days"'), return_markup.index('+ emergency')
]
assert return_order == sorted(return_order), 'Skeleton must follow the live forecast order from Angler’s Note to emergency help'
assert forecast_skeleton.count('skeletonCard(') == 7, 'Skeleton must reserve all seven live forecast cards'
assert 'sk-intelligence' in forecast_skeleton and 'sk-rig-fields' in app_source, 'Tide intelligence and setup controls need matching placeholders'
assert 'sk-weather-table' in app_source and 'sk-outlook-table' in app_source and 'sk-map-actions' in app_source, 'Tables and map actions need matching placeholders'
assert 'sk-chart-compact' in app_source and '>.sk-half' in style_source and '>.sk-full' in style_source, 'Skeleton card spans must mirror responsive dashboard layout'

with sync_playwright() as p:
    b = p.chromium.launch()
    c = b.new_context(viewport={'width':390,'height':844}, timezone_id='Asia/Manila', geolocation={'latitude':10.69,'longitude':122.58}, permissions=['geolocation'])
    pg = c.new_page()
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.on('requestfailed', lambda r: failed_requests.append(r.url + ' :: ' + (r.failure or 'unknown')))
    def startup_route(route):
        url = route.request.url
        if 'open-meteo' in url:
            time.sleep(0.7)
            route.fulfill(json=fixture(url), headers={'access-control-allow-origin':'*'})
        elif url.startswith('file:') or 'cdn.jsdelivr.net' in url or 'nvtlofdxzqrhzhvuetlr.supabase.co' in url:
            route.continue_()
        else:
            route.abort()
    pg.route('**/*', startup_route)
    shots = root/'shots'; shots.mkdir(exist_ok=True)
    pg.goto((root/'dist/index.html').as_uri());
    try: pg.wait_for_selector('.score', timeout=45000)
    except Exception as ex:
        pg.screenshot(path=root/'shots'/'forecast-startup-failure.png', full_page=True)
        raise AssertionError('Forecast startup failed. view='+pg.locator('#view').inner_text()+'; errors='+repr(errors)+'; failed_requests='+repr(failed_requests)) from ex
    assert all(int(v) > int(time.time()*1000) for v in pg.locator('.windows li[data-window-start]').evaluate_all('(els)=>els.map(e=>e.dataset.windowStart)')), 'Today must not recommend windows that have already started'
    assert pg.locator('.panel-intel').is_visible(); assert 'LIVE FISHING INTELLIGENCE' in pg.locator('.panel-intel').inner_text();
    assert pg.locator('.emergency-panel').count() == 1; assert pg.locator('.angler-encouragement').count() == 1; assert pg.locator('.angler-encouragement').evaluate('(e)=>!!(e.compareDocumentPosition(document.querySelector(".days")) & Node.DOCUMENT_POSITION_FOLLOWING)'); assert pg.locator('.emergency-panel').evaluate('(e)=>e.compareDocumentPosition(document.querySelector("footer")) & Node.DOCUMENT_POSITION_FOLLOWING'); 
    assert pg.locator('.brand-row #themeToggle').is_visible(); assert pg.locator('.place #themeToggle').count() == 0; pg.click('#themeToggle'); pg.wait_for_function("document.documentElement.dataset.theme === 'light'"); assert pg.locator('#themeWave').count() == 1; assert pg.locator('#installDlg').count() == 1; assert pg.locator('#footerInstall').is_visible(); pg.click('#footerInstall'); pg.wait_for_selector('#installDlg[open]'); assert pg.locator('#installConfirm').inner_text() in ('How to install', 'Install ZeroAngler'); pg.click('[data-act=installClose]'); pg.wait_for_function("!document.querySelector('#installDlg').open"); assert pg.locator('nav [data-tab=shop]').count() == 1;
    pg.click('header [data-act=loc]'); pg.wait_for_selector('#locDlg[open]'); box=pg.locator('#locDlg').bounding_box(); assert abs((box['y']+box['height']/2)-422) < 80; pg.click('[data-act=close]'); pg.locator('[data-act=map]').scroll_into_view_if_needed(); pg.click('[data-act=map]'); pg.wait_for_selector('#mapDlg[open]'); assert pg.locator('[data-act=mapCenter]').is_visible(); assert pg.locator('#mapExpand').is_visible(); pg.click('#mapExpand'); assert 'is-expanded' in pg.locator('#mapDlg').get_attribute('class'); assert pg.locator('#mapExpand').get_attribute('aria-pressed') == 'true'; pg.click('#mapExpand'); assert 'is-expanded' not in pg.locator('#mapDlg').get_attribute('class'); assert pg.locator('#mapExpand').get_attribute('aria-pressed') == 'false'; assert not pg.locator('#map').evaluate('(e)=>e.hidden'); pg.click('[data-act=mapClose]'); pg.click('header [data-act=loc]'); pg.wait_for_selector('#locDlg[open]'); pg.click('[data-act=close]'); pg.locator('[data-act=map]').scroll_into_view_if_needed(); pg.click('[data-act=map]'); pg.wait_for_selector('#mapDlg[open]'); assert not pg.locator('#map').evaluate('(e)=>e.hidden'); pg.click('[data-act=mapClose]'); pg.click('[data-tab=community]'); pg.wait_for_selector('.community-hero'); assert 'Good catches' in pg.locator('.community-hero').inner_text(); assert pg.locator('[data-auth=signup]').inner_text() == 'Create account'; assert pg.locator('[data-auth=signup]').evaluate('(e)=>getComputedStyle(e).color') != pg.locator('[data-auth=signup]').evaluate('(e)=>getComputedStyle(e).backgroundColor'); assert pg.locator('[data-home]').is_visible(); assert pg.locator('[data-home] svg').count() == 1; assert pg.locator('footer .copyright').inner_text().startswith('© 2027'); assert pg.locator('[data-tab=community] .nav-label').inner_text() == 'Community'; pg.click('[data-tab=about]'); pg.wait_for_selector('.tester-credits'); assert pg.locator('.tester-credits a').count() == 2; assert pg.locator('.copyright a.creator-credit').get_attribute('href') == 'https://jolanclarksorillo.site/'; assert pg.locator('.copyright a.creator-credit').get_attribute('target') == '_blank'; pg.click('[data-home]'); pg.wait_for_selector('.score'); assert pg.locator('[data-tab=shop]').count() == 1, 'static affiliate Shop must be available'; assert pg.locator('[data-tab=gear]').is_visible(), 'Gear locker must remain available'; assert pg.locator('[data-scan-fish]').count() == 0, 'external AI fish scan must remain disabled'; pg.click('[data-home]'); pg.wait_for_selector('.score'); pg.click('[data-home]'); pg.wait_for_selector('.score'); pg.screenshot(path=shots/'1-forecast.png'); assert pg.locator('.bars i').count() == 24, 'hour chart must cover the whole day'
    pg.locator('h2:text("Tide")').scroll_into_view_if_needed(); pg.evaluate("scrollBy(0,500)"); pg.screenshot(path=shots/'x-tide.png')
    pg.screenshot(path=shots/'x-full.png', full_page=True)
    for width in [320,360,375,390,414,430,768,1024,1280,1440]:
        pg.set_viewport_size({'width':width,'height':900}); pg.wait_for_timeout(120); assert pg.evaluate('document.documentElement.scrollWidth') <= width, f'horizontal overflow at viewport {width}px'
    pg.set_viewport_size({'width':390,'height':844})
    assert pg.evaluate('document.documentElement.scrollWidth') <= 390, 'horizontal overflow'
    # calibration: predicted high + 40 min
    before = pg.locator('.tides').inner_text()
    past_high = next(start+i*3600 for i in range(7*24-1, 0, -1) if (lambda h: h[i]>h[i-1] and h[i]>=h[i+1])(fixture('marine-api')['hourly']['sea_level_height_msl']) and start+i*3600 < now-7200)
    pg.fill('#obsTime', time.strftime('%Y-%m-%dT%H:%M', time.gmtime(past_high+2400+28800))); pg.click('[data-obs=high]')
    pg.wait_for_selector('text=from your 1 observation')
    assert pg.locator('.tides').inner_text() != before
    pg.click('[data-day="3"]'); assert pg.locator('[data-day="3"]').get_attribute('aria-pressed') == 'true'
    pg.select_option('#depth', 'deep')
    # location
    pg.click('header [data-act=loc]'); pg.fill('[name=q]', 'Carles'); pg.click('#searchForm button'); pg.click('[data-name=Carles]'); pg.wait_for_selector('.score')
    assert pg.inner_text('#placeName') == 'Carles'
    pg.click('header [data-act=loc]'); pg.click('[data-act=detect]'); pg.wait_for_function("document.querySelector('#placeName').textContent=='My location'"); pg.wait_for_selector('.score')
    # trips
    pg.click('[data-tab=trips]')
    assert pg.input_value('#tripForm [name=count]') == ''
    assert pg.input_value('#tripForm [name=method]') == ''
    assert pg.input_value('#tripForm [name=approach]') == ''
    assert pg.locator('#fishScanConsent').count() == 0, 'AI fish scanning must be removed in free-only mode'
    assert pg.locator('[data-scan-fish]').count() == 0, 'No external recognition upload control may remain'
    pg.select_option('#tripForm [name=method]', 'spinning')
    pg.select_option('#tripForm [name=approach]', 'lure')
    pg.fill('[name=notes]', 'Keep these typed notes when I save a spot.')
    pg.click('header [data-act=loc]'); pg.wait_for_selector('#locDlg[open]'); pg.fill('#spotName', 'Test saved spot'); pg.click('[data-act=save]')
    assert pg.locator('#tripForm [name=notes]').input_value() == 'Keep these typed notes when I save a spot.', 'saving a spot must not clear typed trip notes'
    pg.click('[data-act=close]')
    pg.fill('#tripForm [name=when]', time.strftime('%Y-%m-%dT%H:%M', time.gmtime(time.time()+28800-300)))
    pg.select_option('#tripForm [name=method]', 'spinning')
    pg.select_option('#tripForm [name=approach]', 'lure')
    for i in range(5):
        pg.fill('#tripForm [name=when]', time.strftime('%Y-%m-%dT%H:%M', time.gmtime(time.time()+28800-300)))
        pg.select_option('#tripForm [name=method]', 'spinning')
        pg.select_option('#tripForm [name=approach]', 'lure')
        pg.fill('[name=count]', str(i%2)); pg.fill('[name=species]', '<img src=x onerror=alert(1)>' if i == 0 else 'Snapper')
        validity = pg.locator('#tripForm').evaluate("(f)=>({valid:f.checkValidity(),invalid:[...f.elements].filter(e=>!e.checkValidity()).map(e=>({name:e.name,value:e.value,message:e.validationMessage}))})")
        assert validity['valid'], 'trip form invalid before save: '+repr(validity)
        pg.click('#tripForm button[type=submit]')
        try:
            pg.wait_for_function(f"document.querySelectorAll('[data-del]').length=={i+1}", timeout=10000)
        except Exception:
            print('trip save diagnostic', {'count':pg.locator('#tripForm [name=count]').input_value() if pg.locator('#tripForm').count() else None,'method':pg.locator('#tripForm [name=method]').input_value() if pg.locator('#tripForm').count() else None,'approach':pg.locator('#tripForm [name=approach]').input_value() if pg.locator('#tripForm').count() else None,'when':pg.locator('#tripForm [name=when]').input_value() if pg.locator('#tripForm').count() else None,'msg':pg.locator('#tripMsg').inner_text() if pg.locator('#tripMsg').count() else 'form rerendered'})
            raise
    pg.wait_for_selector('text=From 5 trips'); assert pg.locator('img[src=x]').count() == 0
    pg.screenshot(path=shots/'3-trips.png')
    pg.reload(); pg.wait_for_selector('.score'); pg.click('[data-tab=trips]'); pg.wait_for_selector('[data-del]'); assert pg.locator('[data-del]').count() == 5
    pg.click('[data-home]')
    pg.wait_for_selector('.panel-rig')
    assert 'Add your rod maximum lure weight' in pg.locator('.panel-rig').inner_text()
    assert 'Your rod: ,' not in pg.locator('.panel-rig').inner_text()
    pg.click('[data-home]')
    pg.click('header [data-act=loc]')
    pg.click('#locDlg [data-act=close]')
    pg.wait_for_selector('#locDlg', state='hidden')
    pg.click('[data-act=map]')
    pg.wait_for_selector('#map')
    assert not pg.locator('#map').evaluate('(e)=>e.hidden')
    pg.click('[data-act=mapClose]')
    pg.click('header [data-act=loc]')
    pg.click('#locDlg [data-act=close]')
    pg.wait_for_selector('#locDlg', state='hidden')
    pg.click('[data-act=map]')
    pg.wait_for_selector('#map')
    assert not pg.locator('#map').evaluate('(e)=>e.hidden')
    pg.click('[data-act=mapClose]')
    pg.click('[data-tab=trips]')
    pg.fill('[name=notes]', 'Keep these notes while saving a spot')
    pg.click('header [data-act=loc]')
    pg.fill('#spotName', 'QA Saved Spot')
    pg.click('#locDlg [data-act=save]')
    assert pg.locator('#locMsg').inner_text().startswith('Spot saved')
    assert pg.locator('[name=notes]').input_value() == 'Keep these notes while saving a spot'
    pg.click('#locDlg [data-act=close]')
    assert pg.locator('[name=notes]').input_value() == 'Keep these notes while saving a spot'
    pg.click('[data-tab=gear]')
    pg.wait_for_selector('#gearForm select[name=reelType]')
    assert pg.locator('#gearForm select[name=reelType]').input_value() == 'spinning'
    assert pg.locator('#gearForm [name=rod]').is_visible()
    for field in ('reel','gearRatio','maxDrag','rodLength','rodMax','lureG','line','leader'):
        assert pg.locator('#gearForm [name="'+field+'"]').input_value() == '', field + ' must start empty; examples are placeholders'
    converter = pg.locator('.weight-converter')
    assert converter.bounding_box()['width'] >= pg.locator('#view').bounding_box()['width'] * .85, 'weight converter must span the Gear grid'
    assert pg.locator('.gear-tabs button').count() == 6, 'Gear should have six balanced guide sections'
    pg.click('[data-geartab=baits]'); assert pg.locator('.lure-guide-grid article').count() == 7; assert pg.locator('.bait-alternatives').is_visible(); assert 'hot dog' in pg.locator('.bait-alternatives').inner_text().lower(); assert 'shrimp' in pg.locator('.bait-alternatives').inner_text().lower()
    pg.click('[data-geartab=techniques]'); assert pg.locator('.technique-card').count() >= 10; assert pg.locator('.responsible').is_visible()
    pg.click('[data-geartab=rigs]'); assert pg.locator('.rigs details').count() == 6 and pg.locator('.knots details').count() == 5
    pg.locator('.knots summary').first.click(); assert 'overhand' in pg.locator('.knots details').first.inner_text()
    pg.click('[data-geartab=care]')
    assert 'If you skip it' in pg.locator('.maintenance-output').inner_text()
    for reel in ('spinning', 'baitcasting'):
        pg.select_option('#maintenanceReel', reel)
        for lub, oil, grease in (('none', False, False), ('oil', True, False), ('grease', False, True), ('both', True, True)):
            pg.select_option('#maintenanceLubricant', lub)
            text = pg.locator('.maintenance-output').inner_text()
            assert 'Tighten' in text
            assert ('Oil (thin liquid' in text) == oil and ('Grease (thick paste' in text) == grease, reel + ' ' + lub
    pg.click('[data-geartab=setup]'); pg.wait_for_selector('#gearForm')
    pg.select_option('#gearForm [name=reelType]', 'baitcasting')
    pg.wait_for_selector('#gearForm [name=reelProfile]')
    assert pg.locator('#gearForm [name=rod]').is_visible()
    pg.select_option('#gearForm [name=reelType]', 'handline')
    pg.wait_for_selector('#gearForm [name=spoolType]')
    assert pg.locator('#gearForm [name=rod]').count() == 0
    pg.fill('#gearForm [name=line]', '20 lb mono')
    pg.click('#gearForm button.primary')
    assert pg.locator('#gearMsg').inner_text() == 'Setup saved.'
    pg.select_option('#gearForm [name=reelType]', 'spinning')
    pg.wait_for_selector('#gearForm [name=rod]')
    pg.fill('#gearForm [name=gearRatio]', '5.2:1')
    pg.click('#gearForm button.primary')
    assert pg.locator('#gearMsg').inner_text() == 'Setup saved.'
    pg.fill('#g', '28.35')
    assert pg.input_value('#oz') == '1.000'
    pg.fill('#oz', '2')
    assert pg.input_value('#g') == '56.7'
    with pg.expect_download() as d: pg.click('[data-tab=about]'); pg.click('[data-act=export]')
    assert len(json.loads(pathlib.Path(d.value.path()).read_text())['trips']) == 5
    # offline: cached forecast
    pg.unroute('**/*'); pg.route('**/*', lambda r: r.continue_() if r.request.url.startswith('file:') else r.abort())
    pg.click('[data-home]'); pg.reload(); pg.wait_for_selector('text=No connection'); 
    # dark
    pg.emulate_media(color_scheme='dark'); pg.screenshot(path=shots/'2-dark.png')
    # Desktop responsive layout: community auth split, trip bento and gear guide.
    desktop = b.new_context(viewport={'width':1440,'height':1000}, timezone_id='Asia/Manila')
    dp = desktop.new_page()
    desktop_errors = []
    dp.on('pageerror', lambda e: desktop_errors.append(str(e)))
    dp.route('**/*', lambda r: r.fulfill(json=fixture(r.request.url), headers={'access-control-allow-origin':'*'}) if 'open-meteo' in r.request.url else (r.continue_() if r.request.url.startswith('file:') or 'cdn.jsdelivr.net' in r.request.url or 'nvtlofdxzqrhzhvuetlr.supabase.co' in r.request.url else r.abort()))
    dp.goto((root/'dist/index.html').as_uri())
    dp.wait_for_selector('.score', timeout=45000)
    dp.click('[data-tab=community]')
    dp.wait_for_selector('#view.view-community .community-x-layout')
    assert dp.locator('.community-x-aside').is_visible()
    assert dp.locator('.community-x-layout').evaluate('(e)=>getComputedStyle(e).gridTemplateColumns.trim().split(/\\s+/).length === 2'), 'Community desktop view should show timeline and side rail'
    dp.wait_for_selector('#view.view-community .community-auth-panel')
    panel = dp.locator('.community-auth-panel')
    auth = dp.locator('.community-auth-panel .community-auth')
    assert panel.evaluate('(e)=>getComputedStyle(e).display') == 'grid'
    assert auth.bounding_box()['x'] > panel.bounding_box()['x'] + panel.bounding_box()['width'] * .25
    assert dp.evaluate('document.documentElement.scrollWidth') <= 1440, 'desktop community horizontal overflow'
    dp.screenshot(path=shots/'desktop-community.png', full_page=True)
    dp.click('[data-tab=trips]')
    dp.wait_for_selector('#tripForm')
    trip_form = dp.locator('#tripForm').locator('xpath=ancestor::section[1]')
    intelligence = dp.locator('.intelligence')
    assert abs(trip_form.bounding_box()['y'] - intelligence.bounding_box()['y']) < 12, 'trip and intelligence cards should align on desktop'
    assert trip_form.bounding_box()['x'] + trip_form.bounding_box()['width'] <= intelligence.bounding_box()['x'] + 20, 'trip and intelligence cards should not overlap'
    dp.click('[data-tab=gear]')
    dp.wait_for_selector('.gear-guide')
    gear_card = dp.locator('#gearForm').locator('xpath=ancestor::section[1]')
    guide_card = dp.locator('.gear-guide')
    assert abs(gear_card.bounding_box()['y'] - guide_card.bounding_box()['y']) < 12, 'gear cards should align on desktop'
    assert dp.locator('.weight-converter').bounding_box()['width'] > dp.locator('#view').bounding_box()['width'] * .8, 'weight converter should occupy the full row'
    dp.click('[data-home]')
    dp.wait_for_selector('.panel-score')
    assert dp.locator('.panel-score').bounding_box()['height'] < dp.locator('.panel-tide').bounding_box()['height'], 'forecast score card should size to content rather than stretch to tide height'
    assert not desktop_errors, repr(desktop_errors)
    dp.screenshot(path=shots/'desktop-gear.png', full_page=True)
    desktop.close()
    # Phone-sized touch device requesting a desktop site: restore the physical device viewport.
    phone_desktop = b.new_context(viewport={'width':980,'height':1600}, screen={'width':980,'height':1600}, is_mobile=True, has_touch=True, timezone_id='Asia/Manila')
    mdesk = phone_desktop.new_page()
    mdesk.route('**/*', lambda r: r.fulfill(json=fixture(r.request.url), headers={'access-control-allow-origin':'*'}) if 'open-meteo' in r.request.url else (r.continue_() if r.request.url.startswith('file:') or 'cdn.jsdelivr.net' in r.request.url or 'nvtlofdxzqrhzhvuetlr.supabase.co' in r.request.url else r.abort()))
    mdesk.goto((root/'dist/index.html').as_uri()); mdesk.wait_for_selector('.score', timeout=45000)
    assert mdesk.locator('html').evaluate('(e)=>e.classList.contains("touch-compact")'), 'touch devices in wide desktop mode should recover a compact viewport'
    assert mdesk.locator('#view').evaluate("(e)=>getComputedStyle(e).gridTemplateColumns.trim().split(/\\s+/).length === 1"), 'phone desktop-site mode should use a single-column page grid'
    assert mdesk.locator('#view').evaluate('(e)=>e.scrollWidth <= e.clientWidth + 1'), 'page content must fit the responsive view container'
    for tab in ('trips','community','gear','shop'):
        mdesk.click('[data-tab="'+tab+'"]')
        mdesk.wait_for_timeout(80)
        assert mdesk.locator('#view').evaluate("(e)=>getComputedStyle(e).gridTemplateColumns.trim().split(/\\s+/).length === 1"), tab + ' should use one column on a phone in desktop-site mode'
        assert mdesk.locator('#view').evaluate('(e)=>e.scrollWidth <= e.clientWidth + 1'), tab + ' overflows its phone layout container'
        if tab == 'community':
            mdesk.wait_for_selector('.community-x-layout', timeout=45000)
            assert mdesk.locator('.community-x-layout').count() == 1
            assert mdesk.locator('.community-x-aside').is_visible()
    mdesk.click('[data-tab=community]')
    assert mdesk.locator('.community-x-layout').evaluate('(e)=>getComputedStyle(e).gridTemplateColumns.trim().split(/\\s+/).length === 1'), 'Community must become a single-column timeline on mobile'
    mdesk.click('[data-tab=gear]'); mdesk.wait_for_selector('.weight-converter')
    assert mdesk.locator('.weight-converter').bounding_box()['width'] > mdesk.locator('#view').bounding_box()['width'] * .85, 'weight converter should be full width on a phone in desktop-site mode'
    mdesk.click('[data-home]'); mdesk.wait_for_selector('.panel-score')
    assert mdesk.locator('.panel-score').bounding_box()['width'] > mdesk.locator('#view').bounding_box()['width'] * .85, 'forecast cards should stack at phone width in desktop-site mode'
    mdesk.goto((root/'dist/admin.html').as_uri()); mdesk.wait_for_selector('.admin-login', timeout=45000)
    assert mdesk.locator('#view').evaluate('(e)=>e.scrollWidth <= e.clientWidth + 1'), 'admin login should not overflow a touch device in desktop-site mode'
    assert mdesk.locator('.admin-login').bounding_box()['width'] <= mdesk.locator('#view').bounding_box()['width'], 'admin login card should fit the compact viewport'
    phone_desktop.close()
    # A blocked Community SDK must show a retryable error instead of an endless loading state.
    blocked = b.new_context(viewport={'width':390,'height':844}, timezone_id='Asia/Manila')
    def blocked_route(route):
        url = route.request.url
        if 'cdn.jsdelivr.net/npm/@supabase/supabase-js@2.89.0/dist/umd/supabase.min.js' in url:
            route.abort()
        elif 'open-meteo' in url:
            route.fulfill(json=fixture(url), headers={'access-control-allow-origin':'*'})
        elif url.startswith('file:') or 'cdn.jsdelivr.net' in url or 'nvtlofdxzqrhzhvuetlr.supabase.co' in url:
            route.continue_()
        else:
            route.abort()
    blocked.route('**/*', blocked_route)
    bp = blocked.new_page()
    bp.on('pageerror', lambda e: errors.append(str(e)))
    bp.goto((root/'dist/index.html').as_uri()); bp.wait_for_selector('.score', timeout=45000)
    bp.click('[data-tab=community]'); bp.wait_for_selector('.community-error')
    assert bp.locator('[data-community=retry]').is_visible()
    bp.click('[data-community=retry]'); bp.wait_for_selector('.community-error')
    assert 'Retry Community' in bp.locator('.community-error').inner_text()
    blocked.close()
    # Severe wave fixtures must cap the day score and produce an explicit marine warning.
    severe = b.new_context(viewport={'width':390,'height':844}, timezone_id='Asia/Manila')
    def severe_route(route):
        url = route.request.url
        if 'marine-api' in url:
            data = fixture(url)
            data['hourly']['wave_height'] = [4.0] * len(data['hourly']['wave_height'])
            route.fulfill(json=data, headers={'access-control-allow-origin':'*'})
        elif 'open-meteo' in url:
            route.fulfill(json=fixture(url), headers={'access-control-allow-origin':'*'})
        elif url.startswith('file:') or 'cdn.jsdelivr.net' in url or 'nvtlofdxzqrhzhvuetlr.supabase.co' in url:
            route.continue_()
        else:
            route.abort()
    severe.route('**/*', severe_route)
    sp = severe.new_page()
    sp.on('pageerror', lambda e: errors.append(str(e)))
    sp.goto((root/'dist/index.html').as_uri()); sp.wait_for_selector('.score', timeout=45000)
    assert int(sp.locator('.panel-score .num').inner_text()) <= 25, '4 m waves must cap daily score at 25'
    assert 'Significant waves: up to 4.0 m' in sp.locator('.warn', has_text='Significant waves').inner_text()
    severe.close()
    b.close()
    print('errors:', errors); assert not errors
    print('e2e passed')
