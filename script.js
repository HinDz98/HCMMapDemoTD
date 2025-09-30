document.addEventListener('DOMContentLoaded', () => {
    // 1. Khởi tạo Bản đồ Leaflet
    const map = L.map('map-hcm', {
        // Thiết lập tọa độ trung tâm TP HCM
        center: [10.7769, 106.7000], 
        zoom: 10,
        // Ngăn chặn cuộn chuột (scroll) để không ảnh hưởng đến trang web
        scrollWheelZoom: false 
    });

    // Thêm lớp bản đồ nền từ OpenStreetMap
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="http://osm.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);

    // Dữ liệu GeoJSON giả định cho các Quận/Huyện TP HCM (Mục đích minh họa)
    // Trong thực tế, bạn sẽ cần dữ liệu ranh giới Phường/Xã chi tiết
    const hcmDistricts = {
        "type": "FeatureCollection",
        "features": [
            { "type": "Feature", "properties": { "ten_huyen": "Quận 1", "danso": 100000, "dientich": 7.72 }, "geometry": { "type": "Polygon", "coordinates": [[[106.69, 10.78], [106.69, 10.79], [106.70, 10.79], [106.70, 10.78], [106.69, 10.78]]] } },
            { "type": "Feature", "properties": { "ten_huyen": "Quận Bình Thạnh", "danso": 500000, "dientich": 20.78 }, "geometry": { "type": "Polygon", "coordinates": [[[106.70, 10.80], [106.71, 10.80], [106.71, 10.82], [106.70, 10.82], [106.70, 10.80]]] } },
            { "type": "Feature", "properties": { "ten_huyen": "Huyện Củ Chi (Sáp nhập mới)", "danso": 300000, "dientich": 435.00 }, "geometry": { "type": "Polygon", "coordinates": [[[106.40, 11.00], [106.45, 11.00], [106.45, 11.05], [106.40, 11.05], [106.40, 11.00]]] } },
            { "type": "Feature", "properties": { "ten_huyen": "TP Thủ Đức", "danso": 1100000, "dientich": 211.56 }, "geometry": { "type": "Polygon", "coordinates": [[[106.75, 10.80], [106.80, 10.80], [106.80, 10.85], [106.75, 10.85], [106.75, 10.80]]] } },
            // Thêm các hình học giả định khác để bản đồ phong phú hơn
        ]
    };

    // 2. Thiết lập Biến thể Hiện thị (Metrics)
    let currentMetric = 'dientich'; // Mặc định là Diện tích

    // Hàm lấy màu dựa trên giá trị (đã chuẩn hóa)
    function getColor(value) {
        // Đây là hàm tạo màu mô phỏng theo dải màu của bản đồ gốc
        // Giá trị càng cao (gần 1), màu càng đậm (Đỏ/Cam); Giá trị càng thấp (gần 0), màu càng nhạt (Trắng/Xanh)
        return value > 0.8 ? '#cc7000' :
               value > 0.6 ? '#ff9933' :
               value > 0.4 ? '#ffc04d' :
               value > 0.3 ? '#00b300' :
               value > 0.2 ? '#b3ffb3' :
               value > 0.1 ? '#e6ffe6' :
                             '#ffffff';
    }

    // Hàm xác định kiểu dáng cho từng khu vực
    function style(feature) {
        // Lấy giá trị của chỉ số hiện tại (dân số, diện tích)
        const value = feature.properties[currentMetric];

        // Chuẩn hóa giá trị (chia cho giá trị lớn nhất giả định để có màu sắc)
        let normalizedValue = 0;
        if (currentMetric === 'dientich') normalizedValue = value / 450; // Giả định max 450 km2
        if (currentMetric === 'danso') normalizedValue = value / 1200000; // Giả định max 1.2 triệu người
        if (currentMetric === 'matdo') normalizedValue = value / 50000; // Giả định max 50000 người/km2

        return {
            fillColor: getColor(normalizedValue),
            weight: 2,
            opacity: 1,
            color: 'white',
            dashArray: '3',
            fillOpacity: 0.7
        };
    }

    // 3. Xử lý Tương tác (Hover và Style)
    let geojsonLayer; // Biến để lưu trữ lớp GeoJSON

    function highlightFeature(e) {
        const layer = e.target;

        // Đổi kiểu dáng khi rê chuột
        layer.setStyle({
            weight: 5,
            color: '#666',
            dashArray: '',
            fillOpacity: 0.9
        });

        if (!L.Browser.ie && !L.Browser.opera && !L.Browser.edge) {
            layer.bringToFront();
        }
        
        // Hiện Tooltip
        layer.bindTooltip(`<b>${layer.feature.properties.ten_huyen}</b><br>Dân số: ${layer.feature.properties.danso.toLocaleString()} người<br>Diện tích: ${layer.feature.properties.dientich.toFixed(2)} km²`, { 
            permanent: true, 
            direction: 'center', 
            className: 'map-tooltip' 
        }).openTooltip();
    }

    function resetHighlight(e) {
        geojsonLayer.resetStyle(e.target);
        e.target.closeTooltip();
    }

    function onEachFeature(feature, layer) {
        layer.on({
            mouseover: highlightFeature,
            mouseout: resetHighlight,
        });
    }

    // 4. Hàm chính để tải và vẽ dữ liệu
    function loadAndDrawMap() {
        // Xóa lớp bản đồ cũ nếu có
        if (geojsonLayer) {
            map.removeLayer(geojsonLayer);
        }

        // Tạo lớp GeoJSON mới
        geojsonLayer = L.geoJSON(hcmDistricts, {
            style: style,
            onEachFeature: onEachFeature
        }).addTo(map);

        // Đặt lại giới hạn bản đồ để vừa với dữ liệu
        map.fitBounds(geojsonLayer.getBounds());
    }

    // 5. Xử lý sự kiện click nút
    const buttons = document.querySelectorAll('.control-panel button');

    buttons.forEach(button => {
        button.addEventListener('click', function() {
            // Xóa trạng thái active của tất cả các nút
            buttons.forEach(b => b.classList.remove('active'));
            // Đặt trạng thái active cho nút được click
            this.classList.add('active');

            // Cập nhật chỉ số và vẽ lại bản đồ
            if (this.id === 'btn_dientich') currentMetric = 'dientich';
            if (this.id === 'btn_danso') currentMetric = 'danso';
            if (this.id === 'btn_matdo') {
                // Giả định tính mật độ dân số
                hcmDistricts.features.forEach(f => {
                    if (f.properties.dientich > 0) {
                        f.properties.matdo = f.properties.danso / f.properties.dientich;
                    } else {
                        f.properties.matdo = 0;
                    }
                });
                currentMetric = 'matdo';
            }
            
            loadAndDrawMap();
        });
    });

    // Tải bản đồ lần đầu
    loadAndDrawMap();

    // Kích hoạt nút Diện tích ban đầu
    document.getElementById('btn_dientich').classList.add('active');
});
